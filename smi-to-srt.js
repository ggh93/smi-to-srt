const fs = require('fs');
const iconv = require('iconv-lite');

function detectEncoding(buffer) {
  // 파일의 시작 부분을 체크해서 인코딩 감지
  const sample = buffer.slice(0, 1000).toString('binary');
  
  // UTF-8 BOM 체크
  if (buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    return 'utf8';
  }
  
  // 한글이 포함되어 있는지 체크 (CP949/EUC-KR)
  // \xb0~\xfe 범위는 한글 영역
  const koreanPattern = /[\xb0-\xfe][\xa1-\xfe]/;
  if (koreanPattern.test(sample)) {
    return 'cp949'; // 또는 'euc-kr'
  }
  
  // 기본은 UTF-8
  return 'utf8';
}

function smiToSrt(smiContent) {
  // SYNC 태그들을 추출
  const syncRegex = /<SYNC Start=(\d+)><P Class=\w+>(.*?)(?=<SYNC|$)/gis;
  const matches = [...smiContent.matchAll(syncRegex)];
  
  let srtContent = '';
  let index = 1;
  
  for (let i = 0; i < matches.length; i++) {
    const startTime = parseInt(matches[i][1]);
    let text = matches[i][2].trim();
    
    // 빈 자막(&nbsp;) 건너뛰기
    if (!text || text === '&nbsp;' || text.includes('&nbsp;') && text.length < 10) {
      continue;
    }
    
    // HTML 태그 처리
    text = text
      .replace(/<br>/gi, '\n')           // <br>을 줄바꿈으로
      .replace(/<i>/gi, '')              // 이탤릭 태그 제거
      .replace(/<\/i>/gi, '')
      .replace(/<b>/gi, '')              // 볼드 태그 제거
      .replace(/<\/b>/gi, '')
      .replace(/&nbsp;/g, ' ')           // &nbsp; 처리
      .replace(/<[^>]+>/g, '')           // 나머지 HTML 태그 제거
      .trim();
    
    // 빈 텍스트면 건너뛰기
    if (!text) continue;
    
    // 다음 자막의 시작 시간을 현재 자막의 종료 시간으로
    const endTime = i < matches.length - 1 
      ? parseInt(matches[i + 1][1]) 
      : startTime + 2000;
    
    // SRT 형식으로 작성
    srtContent += `${index}\n`;
    srtContent += `${msToSrtTime(startTime)} --> ${msToSrtTime(endTime)}\n`;
    srtContent += `${text}\n\n`;
    index++;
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

// 파일 읽기 및 변환
const inputFile = process.argv[2] || 'movie.smi';
const outputFile = process.argv[3] || inputFile.replace('.smi', '.srt');

try {
  console.log(`변환 시작: ${inputFile} -> ${outputFile}`);
  
  // 파일을 버퍼로 읽기
  const buffer = fs.readFileSync(inputFile);
  
  // 인코딩 자동 감지
  const encoding = detectEncoding(buffer);
  console.log(`감지된 인코딩: ${encoding}`);
  
  // 올바른 인코딩으로 디코딩
  let smiContent;
  if (encoding === 'utf8') {
    smiContent = buffer.toString('utf8');
  } else {
    smiContent = iconv.decode(buffer, encoding);
  }
  
  const srtContent = smiToSrt(smiContent);
  
  // UTF-8로 저장
  fs.writeFileSync(outputFile, srtContent, 'utf8');
  
  console.log(`✅ 변환 완료! ${outputFile} 파일이 생성되었습니다.`);
} catch (error) {
  console.error('❌ 에러 발생:', error.message);
  process.exit(1);
}
