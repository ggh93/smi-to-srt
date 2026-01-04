# 해당 함수를 만든이유
PC에서는 자막송출이 잘되는데 TV로 볼때 자막읽힘이 안되서 해당 함수를 만들었습니다.

# 버전v2가 만들어진이유
ANSI 인코딩된 SMI 파일을 업로드했는데 글자가 깨짐. 먼저 파일을 확인해보고, ANSI(CP949/EUC-KR) 인코딩을 제대로 처리할 수 있도록 스크립트를 수정해야 함.
Node.js에서는 기본적으로 UTF-8, latin1, ascii 등만 지원하고 CP949나 EUC-KR 같은 한국어 인코딩은 별도 라이브러리가 필요함 iconv-lite 라이브러리를 사용

# smi-to-srt v2 차이점
smi-to-srt-v2 => iconv-lite및 전처리 추가

# node start
node smi-to-srt-v2.js [변환파일명].smi

# 2026.01.04 버그확인
태그가 많을시(자막 동작액션등) 변환이 제대로안됨
```
    <SYNC Start=6000><P Class=KRCC>
    <font color=violet>W
    <SYNC Start=6500><P Class=KRCC>
    <font color=violet>W<font color=pink>e
    <SYNC Start=9000><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A
    <SYNC Start=9500><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>r
    <SYNC Start=10000><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>re
    <SYNC Start=11500><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>re&nbsp;&nbsp;<font color=violet>F
    <SYNC Start=12000><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>re&nbsp;&nbsp;<font color=violet>F<font color=pink>a
    <SYNC Start=12500><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>re&nbsp;&nbsp;<font color=violet>F<font color=pink>am
    <SYNC Start=13000><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>re&nbsp;&nbsp;<font color=violet>F<font color=pink>ami
    <SYNC Start=13500><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>re&nbsp;&nbsp;<font color=violet>F<font color=pink>amil
    <SYNC Start=14000><P Class=KRCC>
    <font color=violet>W<font color=pink>e&nbsp;&nbsp;<font color=violet>A<font color=pink>re&nbsp;&nbsp;<font color=violet>F<font color=pink>amily
    <SYNC Start=15000><P Class=KRCC>&nbsp;
    <SYNC Start=15500><P Class=KRCC>
    <font color=pink>T&nbsp;&nbsp;&nbsp;E&nbsp;&nbsp;&nbsp;A&nbsp;&nbsp;&nbsp;M<br>
    <font color=violet>W&nbsp;&nbsp;&nbsp;&nbsp;A&nbsp;&nbsp;&nbsp;&nbsp;F
    <SYNC Start=21000><P Class=KRCC>&nbsp;
    <SYNC Start=22000><P Class=KRCC>
    <font color=ccffaa>Sub2smi&nbsp; <font color=yellow>by&nbsp; <font color=skyblue>HAKOBO
    <SYNC Start=26000><P Class=KRCC>&nbsp;
    <SYNC Start=38583><P Class=KRCC>
```

# SMI to SRT 변환기 - 최종 완성판 v2 🎬

## 준비사항
```bash
npm install iconv-lite
```

---

## 🌟 smi-to-srt-improved.js - 최종 추천! ⭐⭐⭐

**모든 문제 해결 완료!**

### 주요 기능
✅ **강화된 인코딩 자동 감지** (파일 전체 샘플링)
✅ **EUC-KR/CP949 완벽 지원** (앞부분이 영문이어도 OK)
✅ **띄어쓰기 있는 파일명 지원**
✅ **연속 자막 그룹화** (노래방 스타일 자막 처리)
✅ **수동 인코딩 지정 가능** (자동 감지 실패시)

---

## 📋 사용법

### 1️⃣ 기본 사용 (가장 간단!)
```bash
node smi-to-srt-improved.js movie.smi
```

### 2️⃣ 띄어쓰기 있는 파일명
```bash
# 모두 작동!
node smi-to-srt-improved.js 인생은 아름다워.smi
node smi-to-srt-improved.js "Life is Beautiful.smi"
node smi-to-srt-improved.js 인생은_아름다워.smi
```

### 3️⃣ 인코딩 강제 지정 (자동 감지 실패시)
```bash
# CP949로 강제 지정
node smi-to-srt-improved.js movie.smi --encoding=cp949

# UTF-8로 강제 지정
node smi-to-srt-improved.js movie.smi --encoding=utf8

# EUC-KR로 강제 지정
node smi-to-srt-improved.js movie.smi --encoding=euc-kr
```

### 4️⃣ 그룹화 시간 조절
```bash
# 2초로 설정 (더 자주 분리)
node smi-to-srt-improved.js movie.smi --threshold=2000

# 5초로 설정 (더 많이 합침)
node smi-to-srt-improved.js movie.smi --threshold=5000
```

### 5️⃣ 복합 옵션
```bash
node smi-to-srt-improved.js 인생은 아름다워.smi output.srt --encoding=cp949 --threshold=5000
```

---

## 🔧 문제별 해결 방법

### 문제 1: EUC-KR 한글이 깨질 때

**증상:**
```
���������� �ϱ� �����
��⸦ �ϰ��� �Ѵ�
```

**해결:**
```bash
# 방법 1: 자동 감지 (개선된 로직)
node smi-to-srt-improved.js movie.smi

# 방법 2: 수동 지정
node smi-to-srt-improved.js movie.smi --encoding=cp949
```

**결과:**
```
간단하지만 하기 어려운
얘기를 하고자 한다
```

---

### 문제 2: font 태그가 많을 때

**원본:**
```smi
<SYNC Start=6000><P Class=KRCC>
<font color=violet>W
<SYNC Start=6500><P Class=KRCC>
<font color=violet>W<font color=pink>e
<SYNC Start=9000><P Class=KRCC>
<font color=violet>W<font color=pink>e  <font color=violet>A
```

**변환 결과:**
```srt
1
00:00:06,000 --> 00:00:09,000
We Are
```

자동으로 그룹화되어 깔끔하게 처리!

---

### 문제 3: 앞부분이 영문인 파일

일부 SMI 파일은 앞부분에 크레딧이나 영문 자막이 있어서 인코딩 감지가 어려웠어요.

**해결:** 파일 전체를 샘플링하여 정확하게 감지!

```
파일 구조:
- 앞부분: 영문 크레딧 (UTF-8처럼 보임)
- 뒷부분: 한글 자막 (EUC-KR)

개선된 감지:
✅ 파일 앞/중간/끝 모두 샘플링
✅ 한글 패턴 10개 이상 발견시 CP949 판정
✅ 더 정확한 인코딩 감지
```

---

## 📊 인코딩 감지 로직

### 이전 버전 (문제 있음)
```
❌ 파일 앞 1000바이트만 확인
❌ 영문이 많으면 UTF-8로 오판
```

### 개선 버전 (현재)
```
✅ 파일 앞/중간/끝 10KB 샘플링
✅ 한글 패턴 정확도 향상
✅ 의심스러우면 CP949 우선
✅ 수동 지정 옵션 제공
```

---

## 🎯 실제 사용 예시

### 예시 1: 일반 한글 자막
```bash
$ node smi-to-srt-improved.js movie.smi

변환 시작: movie.smi -> movie.srt
그룹화 임계값: 3000ms
감지된 인코딩: cp949
✅ 변환 완료! movie.srt 파일이 생성되었습니다.
📝 연속된 자막이 그룹화되었습니다.
```

### 예시 2: 앞부분 영문, 뒷부분 한글
```bash
$ node smi-to-srt-improved.js 인생은_아름다워.smi

변환 시작: 인생은_아름다워.smi -> 인생은_아름다워.srt
그룹화 임계값: 3000ms
감지된 인코딩: cp949  ← 정확하게 감지!
✅ 변환 완료!
```

### 예시 3: 인코딩 수동 지정
```bash
$ node smi-to-srt-improved.js movie.smi --encoding=cp949

변환 시작: movie.smi -> movie.srt
그룹화 임계값: 3000ms
강제 인코딩: cp949  ← 수동 지정
✅ 변환 완료!
```

---

## 📺 TV에서 자막 보기

### 1단계: 파일명 맞추기
```
인생은 아름다워.avi
인생은 아름다워.srt
```
**중요:** 확장자만 다르고 이름은 완전히 동일!

### 2단계: 같은 폴더에 넣기
```
USB/
├── 인생은 아름다워.avi
└── 인생은 아름다워.srt
```

### 3단계: TV에서 자막 켜기
리모컨 → 설정/도구 → 자막 → 켜기

---

## 🆚 이전 버전과 비교

| 기능 | v1 (final) | v2 (improved) |
|------|------------|---------------|
| 기본 변환 | ✅ | ✅ |
| 띄어쓰기 파일명 | ✅ | ✅ |
| 그룹화 | ✅ | ✅ |
| UTF-8 감지 | ✅ | ✅ |
| CP949 감지 (영문 많음) | ❌ | ✅ |
| 인코딩 수동 지정 | ❌ | ✅ |
| 전체 파일 샘플링 | ❌ | ✅ |

**결론: v2 (improved) 사용 강력 추천!**

---

## 💡 자주 묻는 질문

**Q: 어떤 스크립트를 써야 하나요?**
A: `smi-to-srt-improved.js` 최종 버전을 사용하세요!

**Q: 한글이 여전히 깨져요!**
A: `--encoding=cp949` 옵션을 추가해보세요.

**Q: 앞부분이 영문인데 뒷부분 한글이 깨져요!**
A: v2 (improved)가 이 문제를 해결합니다!

**Q: 자동 감지가 틀리면?**
A: `--encoding=` 옵션으로 수동 지정하세요.

**Q: 지원하는 인코딩은?**
A: UTF-8, CP949, EUC-KR 모두 지원합니다.

---

## 🎬 변환 예시

### 입력 (인생은_아름다워.smi)
```smi
<SYNC Start=6000><P Class=KRCC>
<font color=violet>W
<SYNC Start=6500><P Class=KRCC>
<font color=violet>W<font color=pink>e
...
<SYNC Start=38583><P Class=KRCC>
<font color=yellow>간단하지만 하기 어려운<br>
얘기를 하고자 한다
```

### 출력 (인생은_아름다워.srt)
```srt
1
00:00:06,000 --> 00:00:09,000
We

2
00:00:09,000 --> 00:00:12,000
We  Are  Family

6
00:00:38,583 --> 00:00:43,922
간단하지만 하기 어려운

얘기를 하고자 한다
```

---

## 📝 기술 정보

- **지원 인코딩:** UTF-8, CP949, EUC-KR
- **자동 감지:** 파일 전체 샘플링 (최대 10KB)
- **그룹화 기본값:** 3초 (3000ms)
- **최대 파일 크기:** 제한 없음
- **Node.js 버전:** 최신 버전 권장

---

## 🎉 변경 이력

### v2 (improved) - 2026-01-04
- ✨ 인코딩 감지 대폭 개선 (전체 파일 샘플링)
- ✨ 수동 인코딩 지정 옵션 추가
- 🐛 앞부분 영문 파일 한글 깨짐 수정
- 🐛 CP949 감지 정확도 향상

### v1 (final) - 2026-01-04
- ✨ 띄어쓰기 파일명 지원
- ✨ 그룹화 기능 추가
- ✨ 기본 인코딩 감지

---

## 📄 라이선스

자유롭게 사용하세요! 🎉

---
마지막 업데이트: 2026-01-04 (v2)