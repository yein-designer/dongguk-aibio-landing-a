/**
 * 지원서 항목·선택지·문구를 한 곳에 모은 파일 (F-14).
 *
 * - 원본: 문서 3의 5장(항목·오류 문구), 문서 5의 3장(필드 이름)·7장(동의 문구).
 * - 항목과 선택지는 모두 [가상]이다. 운영기관이 확정하면 이 파일만 고친다.
 * - 필드 이름(`name`)은 백엔드로 보내는 이름이다. 백엔드가 이름을 정하면 여기서 바꾼다.
 * - B안 저장소(site-b)도 같은 파일을 쓴다. 바꾸면 두 저장소를 같이 고친다.
 */

export type Option = { value: string; label: string };

type Base = {
  name: string;
  label: string;
  required: boolean;
  /** 비어 있을 때 오류 문구 */
  errRequired?: string;
  placeholder?: string;
  caption?: string;
  /** ⑥ 요약에 보일 이름 (없으면 label) */
  summaryLabel?: string;
};

export type FieldDef =
  | (Base & { kind: 'text'; min?: number; max: number; errLength?: string })
  | (Base & { kind: 'tel' })
  | (Base & { kind: 'birth' })
  | (Base & { kind: 'email'; max: number })
  | (Base & { kind: 'select'; options: Option[] })
  | (Base & { kind: 'yearMonth'; years: number[] })
  | (Base & { kind: 'choice'; options: Option[] }) // 하나 고르기 버튼
  | (Base & { kind: 'radio'; options: Option[] }) // 동그라미 라디오
  | (Base & { kind: 'checks'; options: Option[]; none: string }) // 복수 선택, none 값을 고르면 나머지 해제
  | (Base & { kind: 'textarea'; min?: number; max: number; errLength?: string });

export type StepDef = { id: number; title: string; fields: FieldDef[] };

/** 시·도 17곳 (행정구역 이름) */
const regions = [
  '서울특별시', '부산광역시', '대구광역시', '인천광역시', '광주광역시', '대전광역시', '울산광역시', '세종특별자치시',
  '경기도', '강원특별자치도', '충청북도', '충청남도', '전북특별자치도', '전라남도', '경상북도', '경상남도', '제주특별자치도',
].map((r) => ({ value: r, label: r }));

/** 졸업(예정) 연도 범위 [제안]: 2010년 ~ 2030년. 운영기관 기준이 있으면 바꾼다 */
const years = Array.from({ length: 21 }, (_, i) => 2030 - i);

const o = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

/** ① 동의·연락처 (동의는 따로 그린다) */
export const step1Fields = {
  name: { name: 'name', label: '이름', errRequired: '이름을 입력해 주세요', errLength: '이름은 2~20자로 입력해 주세요', min: 2, max: 20 },
  phone: { name: 'phoneNumber', label: '연락처', err: '휴대폰 번호를 확인해 주세요' },
  password: {
    name: 'tempPassword',
    label: '임시 비밀번호 (숫자 4자리 이상)',
    confirmName: 'tempPasswordConfirm',
    confirmLabel: '임시 비밀번호 확인',
    min: 4,
    max: 20, // 최대 20자리는 [제안]
    err: '숫자 4자리 이상 입력해 주세요',
    errMismatch: '비밀번호가 일치하지 않아요',
    caption: '※ 비밀번호는 최소 4자 이상이어야 합니다.',
  },
  agree: { name: 'agreeCheck', label: '[필수] 개인정보 수집·이용에 동의합니다', err: '개인정보 수집·이용에 동의해 주세요' },
};

export const steps: StepDef[] = [
  { id: 1, title: '동의·연락처', fields: [] },
  {
    id: 2,
    title: '인적사항',
    fields: [
      { kind: 'birth', name: 'birthday', label: '생년월일', required: true, errRequired: '생년월일 8자리를 입력해 주세요', placeholder: '예: 19990315' },
      { kind: 'radio', name: 'gender', label: '성별', required: true, errRequired: '성별을 선택해 주세요', options: o([['M', '남'], ['F', '여']]) },
      { kind: 'email', name: 'email', label: '이메일', required: true, errRequired: '이메일 형식을 확인해 주세요', max: 100, placeholder: '예: name@example.com' },
      { kind: 'select', name: 'region', label: '거주 지역', required: true, errRequired: '거주 지역을 선택해 주세요', placeholder: '시·도 선택', options: regions },
    ],
  },
  {
    id: 3,
    title: '지원 자격',
    fields: [
      {
        kind: 'choice', name: 'learningCardStatus', label: '국민내일배움카드', required: true,
        errRequired: '내일배움카드 발급 여부를 선택해 주세요',
        options: o([['issued', '발급'], ['none', '미발급'], ['planned', '발급 예정']]),
        caption: '카드가 없어도 지원할 수 있어요. 합격 후 발급 방법을 안내해 드려요.',
      },
      {
        kind: 'choice', name: 'hasKdtHistory', label: 'KDT(K-디지털 트레이닝) 수강 이력', summaryLabel: 'KDT 수강 이력', required: true,
        errRequired: 'KDT 수강 이력을 선택해 주세요', options: o([['true', '있음'], ['false', '없음']]),
      },
      {
        kind: 'choice', name: 'employmentSupport', label: '국민취업지원제도 참여', summaryLabel: '국민취업지원제도', required: true,
        errRequired: '참여 여부를 선택해 주세요', options: o([['true', '참여 중'], ['false', '미참여']]),
      },
      {
        kind: 'choice', name: 'applyRoute', label: '지원 경로', required: true, errRequired: '지원 경로를 선택해 주세요',
        options: o([
          ['school', '학교·교수 추천'], ['notice', '학과 공지'], ['agency', '취업기관'], ['hrdnet', 'HRD-Net·고용24'],
          ['sns', 'SNS'], ['friend', '지인 추천'], ['etc', '기타'],
        ]),
      },
    ],
  },
  {
    id: 4,
    title: '학력·배경',
    fields: [
      {
        kind: 'choice', name: 'educationStatus', label: '학적 상태', required: true, errRequired: '학적 상태를 선택해 주세요',
        options: o([['enrolled', '재학'], ['leave', '휴학'], ['expected', '졸업 예정'], ['graduated', '졸업'], ['completed', '수료']]),
      },
      { kind: 'text', name: 'schoolName', label: '학교명', required: true, errRequired: '학교명을 입력해 주세요', min: 2, max: 50 },
      { kind: 'text', name: 'major', label: '전공', required: true, errRequired: '전공을 입력해 주세요', min: 2, max: 50 },
      { kind: 'yearMonth', name: 'graduatedDate', label: '졸업(예정) 연월', summaryLabel: '졸업(예정)', required: true, errRequired: '졸업(예정) 연월을 선택해 주세요', years },
      {
        kind: 'choice', name: 'background', label: '출발 배경', required: true, errRequired: '출발 배경을 선택해 주세요',
        options: o([['ai_data', 'AI·데이터'], ['bio', '바이오'], ['etc', '기타']]),
      },
    ],
  },
  {
    id: 5,
    title: '역량·동기',
    fields: [
      {
        kind: 'checks', name: 'tools', label: '다뤄 본 도구', required: true, errRequired: '하나 이상 선택해 주세요', none: 'none',
        options: o([['python', 'Python'], ['r', 'R'], ['sql', 'SQL'], ['ml', '머신러닝 도구'], ['lab', '실험·분석 장비'], ['none', '없음']]),
      },
      { kind: 'text', name: 'certificate', label: '자격증', summaryLabel: '자격증', required: false, max: 200, placeholder: '예: ADsP, 바이오의약품제조 기능사' },
      { kind: 'textarea', name: 'experience', label: '관련 경험 (연구·프로젝트·실무)', summaryLabel: '관련 경험', required: false, max: 1000, placeholder: '연구·프로젝트·실무 경험을 자유롭게 적어 주세요' },
      { kind: 'textarea', name: 'motivation', label: '지원 동기와 수료 후 목표', summaryLabel: '지원 동기', required: true, min: 50, max: 1000, errRequired: '지원 동기를 50자 이상 입력해 주세요', errLength: '지원 동기를 50자 이상 입력해 주세요' },
      { kind: 'textarea', name: 'strength', label: '본인의 강점', required: true, min: 50, max: 1000, errRequired: '강점을 50자 이상 입력해 주세요', errLength: '강점을 50자 이상 입력해 주세요' },
      { kind: 'textarea', name: 'otherEducation', label: '다른 교육 수강 이력', summaryLabel: '다른 교육 이력', required: false, max: 500, placeholder: '수강한 교육 과정과 기간을 적어 주세요' },
    ],
  },
  { id: 6, title: '확인', fields: [] },
];

export const confirmField = { name: 'confirmCheck', label: '입력한 내용이 사실과 같음을 확인했습니다', err: '제출 전 확인에 체크해 주세요' };

/** 지원서 필수 동의 전문 (문서 5의 7장, 요청자 제공 문구 2026-12-14). 운영기관 확인 전 */
export const consentApply = [
  '당사는 지원서를 제출받아 아래와 같이 개인정보를 수집·이용합니다.',
  '■ 개인정보의 수집 및 이용에 관한 사항',
  '- 수집하는 개인정보 항목(지원서 양식 내용 일체): 성명, 전화번호, 주소, 이메일, 학력사항, 경력사항, 자격사항 등과 그 외 지원서 기재 내용 일체',
  '- 개인정보의 이용 목적\n수집된 개인정보를 채용 연계 시 인사서류로 활용하며, 목적 외의 용도로는 사용하지 않습니다.\n상시모집 목적의 인재풀(DB) 등록: 불합격 시에도 제출한 정보는 당사의 다른 교육 과정에 검토될 수 있으며, 적합한 교육 과정이 있으면 최우선으로 검토하여 제안을 드립니다.',
  '■ 개인정보의 보관 및 이용 기간',
  '- 지원 접수 후 3년간 보유 및 이용합니다. 그 이후에는 개인정보보호법에 따라 파기합니다.',
  '* 귀하는 이에 대한 동의를 거부할 수 있습니다. 단, 당사의 교육 참여 및 채용이 불가능할 수 있음을 알려드립니다.',
];

/** 사전알림 동의 전문 초안 [가상] (문서 5의 7장) */
export const consentNotify = [
  '다음 기수 모집 알림을 위해 아래와 같이 개인정보를 수집·이용합니다.',
  '- 이용 목적: 동국대학교 AI바이오 전주기 대응 인재양성 과정 다음 기수 모집 안내',
  '- 수집 항목: 이름, 전화번호',
  '- 보유·이용 기간: 다음 기수 모집 안내 후 지체 없이 파기',
  '- 동의를 거부할 수 있습니다. 다만 거부하면 알림을 받을 수 없습니다.',
];

/** 화면 문구 (문서 3의 5·6장) */
export const msg = {
  demo: '시연용 화면: 입력 내용은 저장되지 않습니다',
  back: '과정 소개로 돌아가기',
  check: '지원 확인 · 이어쓰기',
  prev: '이전',
  save: '임시저장',
  next: '다음',
  submit: '제출하기',
  submitting: '제출 중…',
  summaryLead: "제출 전에 입력한 내용을 확인해 주세요. 고칠 내용이 있으면 '수정'을 눌러요.",
  edit: '수정',
  saved: ['임시저장했어요', '이름·연락처·비밀번호로 이어서 작성할 수 있어요'],
  saveFail: ['임시저장하지 못했어요', '잠시 후 다시 시도해 주세요'],
  exitTitle: '작성한 내용을 임시저장할까요?',
  exitBody: '임시저장하면 이름·연락처·임시 비밀번호로 나중에 이어서 작성할 수 있어요.',
  exitStay: '계속 작성',
  exitSave: '임시저장',
  showPw: '비밀번호 보기',
  hidePw: '비밀번호 숨기기',
  openFull: '전문 보기',
  closeFull: '전문 닫기',
  maxLen: (n: number) => `${n.toLocaleString('ko-KR')}자까지 입력할 수 있어요`,
};

/** 탭 저장소(sessionStorage) 열쇠. 탭을 닫으면 지워진다. localStorage는 쓰지 않는다 */
export const storeKey = {
  result: 'aibio-apply-result', // P-03에 넘길 결과
  retry: 'aibio-apply-retry', // 실패 뒤 `다시 시도`용 입력값
  resume: 'aibio-apply-resume', // P-05 `불러오기`로 받은 임시저장
  closed: 'aibio-notify-closed', // 마감 뒤 P-06 위 안내
};
