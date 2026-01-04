const fs = require('fs');
const iconv = require('iconv-lite');

function detectEncoding(buffer) {
  // 파일 전체에서 샘플링 (앞부분만 보면 영문만 있을 수 있음)
  const fileSize = buffer.length;
  const sampleSize = Math.min(fileSize, 10000); // 최대 10KB 샘플링
  
  // 파일의 여러 부분에서 샘플 추출
  let samples = [];
  samples.push(buffer.slice(0, Math.min(3000, fileSize)).toString('binary'));
  
  if (fileSize > 3000) {
    const midPoint = Math.floor(fileSize / 2);
    samples.push(buffer.slice(midPoint, Math.min(midPoint + 3000, fileSize)).toString('binary'));
  }
  
  if (fileSize > 6000) {
    samples.push(buffer.slice(Math.max(0, fileSize - 3000), fileSize).toString('binary'));
  }
  
  const combinedSample = samples.join('');
  
  // UTF-8 BOM 체크
  if (buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    return 'utf8';
  }
  
  // CP949/EUC-KR 한글 패턴 체크 (더 정확하게)
  // \xb0-\xc8, \xca-\xfd 범위의 첫 바이트와 \xa1-\xfe 범위의 두번째 바이트
  const koreanPattern = /([\xb0-\xc8\xca-\xfd][\xa1-\xfe])/;
  const koreanCount = (combinedSample.match(new RegExp(koreanPattern.source, 'g')) || []).length;
  
  // 한글 패턴이 10개 이상 발견되면 CP949
  if (koreanCount >= 10) {
    return 'cp949';
  }
  
  // UTF-8 패턴 체크 (한글 UTF-8: \xea-\xed 시작)
  const utf8Pattern = /[\xea-\xed][\x80-\xbf][\x80-\xbf]/;
  if (utf8Pattern.test(combinedSample)) {
    return 'utf8';
  }
  
  // 확실하지 않으면 CP949 시도 (한국 자막은 대부분 CP949)
  // 실제 파일 내용에 \xb0-\xfe 범위가 있으면 CP949일 가능성 높음
  const hasHighBytes = /[\x80-\xff]/.test(combinedSample);
  if (hasHighBytes && koreanCount > 0) {
    return 'cp949';
  }
  
  // 기본은 UTF-8
  return 'utf8';
}

function smiToSrtGrouped(smiContent, groupThreshold = 3000) {
  const syncRegex = /<SYNC Start=(\d+)><P Class=\w+>(.*?)(?=<SYNC|$)/gis;
  const matches = [...smiContent.matchAll(syncRegex)];
  
  let srtContent = '';
  let index = 1;
  let groupStartTime = null;
  let groupTexts = [];
  
  for (let i = 0; i < matches.length; i++) {
    const startTime = parseInt(matches[i][1]);
    let text = matches[i][2].trim();
    
    // HTML 태그 제거 및 정리
    text = text
      .replace(/<br>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim();
    
    // 빈 텍스트 건너뛰기
    if (!text) continue;
    
    // 그룹 시작
    if (groupStartTime === null) {
      groupStartTime = startTime;
      groupTexts = [text];
    } else {
      const timeDiff = startTime - groupStartTime;
      
      // 시간 간격이 임계값 이내면 그룹에 추가
      if (timeDiff < groupThreshold) {
        groupTexts.push(text);
      } else {
        // 그룹 완료 - SRT 작성
        const finalText = groupTexts[groupTexts.length - 1]; // 마지막 텍스트 사용
        const endTime = startTime;
        
        srtContent += `${index}\n`;
        srtContent += `${msToSrtTime(groupStartTime)} --> ${msToSrtTime(endTime)}\n`;
        srtContent += `${finalText}\n\n`;
        index++;
        
        // 새 그룹 시작
        groupStartTime = startTime;
        groupTexts = [text];
      }
    }
  }
  
  // 마지막 그룹 처리
  if (groupTexts.length > 0 && groupStartTime !== null) {
    const finalText = groupTexts[groupTexts.length - 1];
    const endTime = groupStartTime + 2000;
    
    srtContent += `${index}\n`;
    srtContent += `${msToSrtTime(groupStartTime)} --> ${msToSrtTime(endTime)}\n`;
    srtContent += `${finalText}\n\n`;
  }
  
  return srtContent;
}

function msToSrtTime(ms) {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = ms % 1000;
  
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(milliseconds).padStart(3, '0')}`;
}

// 띄어쓰기 문제 해결을 위한 인자 파싱
function parseArguments() {
  const args = process.argv.slice(2);
  
  // 옵션과 파일 분리
  const options = {};
  const files = [];
  
  for (const arg of args) {
    if (arg.startsWith('--threshold=')) {
      options.threshold = parseInt(arg.split('=')[1]);
    } else if (arg.startsWith('--encoding=')) {
      options.encoding = arg.split('=')[1];
    } else if (arg.startsWith('--')) {
      // 다른 옵션들은 무시
    } else {
      files.push(arg);
    }
  }
  
  // .smi 파일 찾기 (띄어쓰기로 분리된 경우 합치기)
  let inputFile = '';
  let outputFile = '';
  let foundSmi = false;
  
  for (let i = 0; i < files.length; i++) {
    if (!foundSmi) {
      inputFile += (inputFile ? ' ' : '') + files[i];
      if (files[i].endsWith('.smi')) {
        foundSmi = true;
      }
    } else {
      outputFile += (outputFile ? ' ' : '') + files[i];
    }
  }
  
  // 출력 파일이 없으면 자동 생성
  if (!outputFile) {
    outputFile = inputFile.replace('.smi', '.srt');
  }
  
  // 기본값 설정
  if (!inputFile) {
    inputFile = 'movie.smi';
  }
  if (!outputFile) {
    outputFile = 'movie.srt';
  }
  
  return {
    inputFile,
    outputFile,
    threshold: options.threshold || 3000,
    forcedEncoding: options.encoding
  };
}

// 메인 실행
try {
  const { inputFile, outputFile, threshold, forcedEncoding } = parseArguments();
  
  console.log(`변환 시작: ${inputFile} -> ${outputFile}`);
  console.log(`그룹화 임계값: ${threshold}ms`);
  
  const buffer = fs.readFileSync(inputFile);
  
  let encoding;
  if (forcedEncoding) {
    encoding = forcedEncoding;
    console.log(`강제 인코딩: ${encoding}`);
  } else {
    encoding = detectEncoding(buffer);
    console.log(`감지된 인코딩: ${encoding}`);
  }
  
  let smiContent;
  if (encoding === 'utf8') {
    smiContent = buffer.toString('utf8');
  } else {
    smiContent = iconv.decode(buffer, encoding);
  }
  
  const srtContent = smiToSrtGrouped(smiContent, threshold);
  fs.writeFileSync(outputFile, srtContent, 'utf8');
  
  console.log(`✅ 변환 완료! ${outputFile} 파일이 생성되었습니다.`);
  console.log(`📝 연속된 자막이 그룹화되었습니다.`);
  console.log(`\n💡 팁: 인코딩이 잘못되었다면 --encoding=cp949 또는 --encoding=utf8 옵션을 사용해보세요.`);
} catch (error) {
  console.error('❌ 에러 발생:', error.message);
  console.error('\n사용법:');
  console.error('  node smi-to-srt.js <입력파일.smi> [출력파일.srt] [옵션]');
  console.error('\n옵션:');
  console.error('  --threshold=3000    그룹화 시간 (밀리초)');
  console.error('  --encoding=cp949    인코딩 강제 지정 (cp949, euc-kr, utf8)');
  console.error('\n예시:');
  console.error('  node smi-to-srt.js movie.smi');
  console.error('  node smi-to-srt.js "인생은 아름다워.smi"');
  console.error('  node smi-to-srt.js movie.smi --encoding=cp949');
  console.error('  node smi-to-srt.js movie.smi --threshold=5000');
  process.exit(1);
}
