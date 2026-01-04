const fs = require('fs');
const iconv = require('iconv-lite');

function detectEncoding(buffer) {
  const sample = buffer.slice(0, 1000).toString('binary');
  
  if (buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    return 'utf8';
  }
  
  const koreanPattern = /[\xb0-\xfe][\xa1-\xfe]/;
  if (koreanPattern.test(sample)) {
    return 'cp949';
  }
  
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
    threshold: options.threshold || 3000
  };
}

// 메인 실행
try {
  const { inputFile, outputFile, threshold } = parseArguments();
  
  console.log(`변환 시작: ${inputFile} -> ${outputFile}`);
  console.log(`그룹화 임계값: ${threshold}ms`);
  
  const buffer = fs.readFileSync(inputFile);
  const encoding = detectEncoding(buffer);
  console.log(`감지된 인코딩: ${encoding}`);
  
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
} catch (error) {
  console.error('❌ 에러 발생:', error.message);
  console.error('\n사용법:');
  console.error('  node smi-to-srt.js <입력파일.smi> [출력파일.srt] [--threshold=3000]');
  console.error('\n예시:');
  console.error('  node smi-to-srt.js movie.smi');
  console.error('  node smi-to-srt.js "인생은 아름다워.smi"');
  console.error('  node smi-to-srt.js 인생은 아름다워.smi 인생은 아름다워.srt');
  console.error('  node smi-to-srt.js movie.smi --threshold=5000');
  process.exit(1);
}
