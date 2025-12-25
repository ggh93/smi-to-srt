# 해당 함수를 만든이유
PC에서는 자막송출이 잘되는데 TV로 볼때 자막읽힘이 안되서 해당 함수를 만들었습니다.

# 버전v2가 만들어진이유
ANSI 인코딩된 SMI 파일을 업로드했는데 글자가 깨짐. 먼저 파일을 확인해보고, ANSI(CP949/EUC-KR) 인코딩을 제대로 처리할 수 있도록 스크립트를 수정해야 함.
Node.js에서는 기본적으로 UTF-8, latin1, ascii 등만 지원하고 CP949나 EUC-KR 같은 한국어 인코딩은 별도 라이브러리가 필요함 iconv-lite 라이브러리를 사용

# smi-to-srt v2 차이점
smi-to-srt-v2 => iconv-lite및 전처리 추가

# node start
node smi-to-srt-v2.js [변환파일명].smi