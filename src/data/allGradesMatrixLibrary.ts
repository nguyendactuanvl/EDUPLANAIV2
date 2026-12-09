import type { ExamMatrixTemplate, MatrixRowItem, SpecUnitItem, MatrixSubjectId, MatrixGrade, MatrixSemester } from './matrixLibraryData';

export type SchoolLevelKey = 'Tiểu học' | 'THCS' | 'THPT';

export interface SubjectMeta {
  id: MatrixSubjectId;
  name: string;
  shortLabel: string;
  levels: SchoolLevelKey[];
  grades: MatrixGrade[];
  competencyHeaders: { c1: string; c2: string; c3: string };
}

export const MATRIX_SUBJECT_CATALOG: SubjectMeta[] = [
  {
    id: 'toan',
    name: 'Toán học',
    shortLabel: 'Toán',
    levels: ['Tiểu học', 'THCS', 'THPT'],
    grades: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    competencyHeaders: { c1: 'Giải quyết vấn đề toán học', c2: 'Tư duy và lập luận toán học', c3: 'Mô hình hóa toán học' }
  },
  {
    id: 'tieng_viet',
    name: 'Tiếng Việt',
    shortLabel: 'Tiếng Việt',
    levels: ['Tiểu học'],
    grades: ['1', '2', '3', '4', '5'],
    competencyHeaders: { c1: 'Đọc hiểu văn bản', c2: 'Luyện từ và câu / Chính tả', c3: 'Viết đoạn văn / Bài văn' }
  },
  {
    id: 'ngu_van',
    name: 'Ngữ văn',
    shortLabel: 'Ngữ văn',
    levels: ['THCS', 'THPT'],
    grades: ['6', '7', '8', '9', '10', '11', '12'],
    competencyHeaders: { c1: 'Đọc hiểu văn bản', c2: 'Thực hành tiếng Việt & Viết đoạn', c3: 'Viết bài văn nghị luận' }
  },
  {
    id: 'tieng_anh',
    name: 'Tiếng Anh',
    shortLabel: 'Tiếng Anh',
    levels: ['Tiểu học', 'THCS', 'THPT'],
    grades: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    competencyHeaders: { c1: 'Kiến thức ngôn ngữ (Ngữ âm - Từ vựng - Ngữ pháp)', c2: 'Kĩ năng Đọc hiểu', c3: 'Kĩ năng Viết & Giao tiếp' }
  },
  {
    id: 'tn_xh',
    name: 'Tự nhiên và Xã hội',
    shortLabel: 'TN & XH',
    levels: ['Tiểu học'],
    grades: ['1', '2', '3'],
    competencyHeaders: { c1: 'Nhận thức khoa học', c2: 'Tìm hiểu môi trường tự nhiên & xã hội', c3: 'Vận dụng kiến thức vào đời sống' }
  },
  {
    id: 'khoa_hoc',
    name: 'Khoa học',
    shortLabel: 'Khoa học',
    levels: ['Tiểu học'],
    grades: ['4', '5'],
    competencyHeaders: { c1: 'Nhận thức khoa học tự nhiên', c2: 'Tìm hiểu thế giới tự nhiên', c3: 'Vận dụng kiến thức, kĩ năng đã học' }
  },
  {
    id: 'khtn',
    name: 'Khoa học tự nhiên',
    shortLabel: 'KHTN',
    levels: ['THCS'],
    grades: ['6', '7', '8', '9'],
    competencyHeaders: { c1: 'Nhận thức khoa học tự nhiên', c2: 'Tìm hiểu tự nhiên', c3: 'Vận dụng kiến thức, kĩ năng đã học' }
  },
  {
    id: 'vat_li',
    name: 'Vật lí',
    shortLabel: 'Vật lí',
    levels: ['THPT'],
    grades: ['10', '11', '12'],
    competencyHeaders: { c1: 'Nhận thức Vật lí', c2: 'Tìm hiểu thế giới tự nhiên dưới góc độ Vật lí', c3: 'Vận dụng kiến thức Vật lí' }
  },
  {
    id: 'hoa_hoc',
    name: 'Hóa học',
    shortLabel: 'Hóa học',
    levels: ['THPT'],
    grades: ['10', '11', '12'],
    competencyHeaders: { c1: 'Nhận thức Hóa học', c2: 'Tìm hiểu thế giới tự nhiên dưới góc độ Hóa học', c3: 'Vận dụng kiến thức, kĩ năng đã học' }
  },
  {
    id: 'sinh_hoc',
    name: 'Sinh học',
    shortLabel: 'Sinh học',
    levels: ['THPT'],
    grades: ['10', '11', '12'],
    competencyHeaders: { c1: 'Nhận thức Sinh học', c2: 'Tìm hiểu thế giới sống', c3: 'Vận dụng kiến thức Sinh học' }
  },
  {
    id: 'lich_su_dia_li',
    name: 'Lịch sử và Địa lí',
    shortLabel: 'Lịch sử & Địa lí',
    levels: ['Tiểu học', 'THCS'],
    grades: ['4', '5', '6', '7', '8', '9'],
    competencyHeaders: { c1: 'Nhận thức khoa học Lịch sử & Địa lí', c2: 'Tìm hiểu Lịch sử & Địa lí', c3: 'Vận dụng kiến thức, kĩ năng đã học' }
  },
  {
    id: 'lich_su',
    name: 'Lịch sử',
    shortLabel: 'Lịch sử',
    levels: ['THPT'],
    grades: ['10', '11', '12'],
    competencyHeaders: { c1: 'Tìm hiểu lịch sử', c2: 'Nhận thức và tư duy lịch sử', c3: 'Vận dụng kiến thức, kĩ năng đã học' }
  },
  {
    id: 'dia_li',
    name: 'Địa lí',
    shortLabel: 'Địa lí',
    levels: ['THPT'],
    grades: ['10', '11', '12'],
    competencyHeaders: { c1: 'Nhận thức khoa học địa lí', c2: 'Tìm hiểu địa lí (Kĩ năng bản đồ, biểu đồ)', c3: 'Vận dụng kiến thức địa lí' }
  },
  {
    id: 'dao_duc',
    name: 'Đạo đức',
    shortLabel: 'Đạo đức',
    levels: ['Tiểu học'],
    grades: ['1', '2', '3', '4', '5'],
    competencyHeaders: { c1: 'Nhận thức chuẩn mực hành vi', c2: 'Đánh giá hành vi của bản thân và người khác', c3: 'Điều chỉnh hành vi trong tình huống thực tế' }
  },
  {
    id: 'gdcd',
    name: 'Giáo dục công dân',
    shortLabel: 'GDCD',
    levels: ['THCS'],
    grades: ['6', '7', '8', '9'],
    competencyHeaders: { c1: 'Nhận thức chuẩn mực đạo đức & pháp luật', c2: 'Đánh giá hành vi của bản thân và người khác', c3: 'Điều chỉnh hành vi & giải quyết tình huống' }
  },
  {
    id: 'gdktpl',
    name: 'Giáo dục kinh tế và pháp luật (GDKT&PL)',
    shortLabel: 'GDKT&PL',
    levels: ['THPT'],
    grades: ['10', '11', '12'],
    competencyHeaders: { c1: 'Nhận thức kiến thức kinh tế và pháp luật', c2: 'Tìm hiểu và tham gia hoạt động KT-XH', c3: 'Vận dụng kiến thức giải quyết tình huống thực tiễn' }
  },
  {
    id: 'tin_hoc',
    name: 'Tin học',
    shortLabel: 'Tin học',
    levels: ['Tiểu học', 'THCS', 'THPT'],
    grades: ['3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    competencyHeaders: { c1: 'Sử dụng và quản lí phương tiện CNTT', c2: 'Ứng xử phù hợp trong môi trường số', c3: 'Giải quyết vấn đề với sự hỗ trợ của CNTT' }
  },
  {
    id: 'cong_nghe',
    name: 'Công nghệ',
    shortLabel: 'Công nghệ',
    levels: ['Tiểu học', 'THCS', 'THPT'],
    grades: ['3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    competencyHeaders: { c1: 'Nhận thức công nghệ', c2: 'Giao tiếp & sử dụng công nghệ', c3: 'Đánh giá và thiết kế kĩ thuật' }
  }
];

export function getSchoolLevelForGrade(grade: string): SchoolLevelKey {
  const n = Number(grade);
  if (n >= 1 && n <= 5) return 'Tiểu học';
  if (n >= 6 && n <= 9) return 'THCS';
  return 'THPT';
}

interface UnitBlueprint {
  topic: string;
  unit: string;
  biet: string;
  hieu: string;
  vd: string;
}

type SemesterUnitsMap = Record<'GK1' | 'CK1' | 'GK2' | 'CK2', UnitBlueprint[]>;

const SEMESTERS: Array<{ code: 'GK1' | 'CK1' | 'GK2' | 'CK2'; label: MatrixSemester; fullName: string }> = [
  { code: 'GK1', label: 'Giữa kì I', fullName: 'Giữa học kì I' },
  { code: 'CK1', label: 'Cuối kì I', fullName: 'Cuối học kì I' },
  { code: 'GK2', label: 'Giữa kì II', fullName: 'Giữa học kì II' },
  { code: 'CK2', label: 'Cuối kì II', fullName: 'Cuối học kì II' }
];

// ============================================================================
// KHO CHỦ ĐỀ CHUẨN GDPT 2018 (SGK KẾT NỐI TRI THỨC) CHO CÁC MÔN & KHỐI 1 - 12
// ============================================================================

const CURRICULUM_TOPICS: Record<string, Record<string, [string, string, string, string]>> = {
  // ---- TOÁN HỌC (1..9; 10..12 đã có 12 mẫu chi tiết sẵn) ----
  toan: {
    '1': [
      'Các số từ 0 đến 10; Hình phẳng cơ bản (hình vuông, hình tròn, hình tam giác, hình chữ nhật)',
      'Phép cộng, phép trừ trong phạm vi 10; Các khối lập phương, khối hộp chữ nhật',
      'Các số đến 100; So sánh số có hai chữ số; Đo độ dài (cm)',
      'Phép cộng, phép trừ không nhớ trong phạm vi 100; Thời gian, ngày trong tuần và xem giờ đúng'
    ],
    '2': [
      'Ôn tập các số đến 100; Tia số; Phép cộng, phép trừ qua 10 trong phạm vi 20',
      'Phép cộng, phép trừ có nhớ trong phạm vi 100; Ki-lô-gam, lít; Ngày – giờ và hình tứ giác',
      'Phép nhân, phép chia; Bảng nhân 2, 5 và bảng chia 2, 5; Khối trụ, khối cầu',
      'Các số trong phạm vi 1000; Phép cộng, phép trừ trong phạm vi 1000; Mét, ki-lô-mét; Làm quen với thống kê, xác suất'
    ],
    '3': [
      'Ôn tập phép cộng, trừ trong phạm vi 1000; Bảng nhân, bảng chia 3, 4, 6, 7, 8, 9',
      'Nhân, chia số có hai, ba chữ số với số có một chữ số; Góc vuông, hình tròn; Chu vi hình tam giác, tứ giác',
      'Các số đến 10 000 và 100 000; Làm tròn số; Số La Mã; Diện tích hình vuông, hình chữ nhật',
      'Phép cộng, trừ, nhân, chia trong phạm vi 100 000; Tiền Việt Nam; Thống kê số liệu và khả năng xảy ra sự kiện'
    ],
    '4': [
      'Số tự nhiên đến lớp triệu; Góc nhọn, góc tù, góc bẹt; Đơn vị đo khối lượng (yến, tạ, tấn) và thời gian (giây, thế kỉ)',
      'Phép cộng, phép trừ số tự nhiên; Hai đường thẳng vuông góc, song song; Hình bình hành, hình thoi',
      'Phép nhân, phép chia số có nhiều chữ số; Biểu thức chứa chữ; Tìm số trung bình cộng; Khái niệm phân số',
      'So sánh và rút gọn phân số; Phép cộng, trừ, nhân, chia phân số; Biểu đồ cột và kiểm đếm số lần lặp lại'
    ],
    '5': [
      'Ôn tập và bổ sung về phân số, hỗn số; Số thập phân và so sánh số thập phân; Đơn vị đo diện tích (ha, km²)',
      'Các phép tính cộng, trừ, nhân, chia số thập phân; Diện tích hình tam giác, hình thang, hình tròn',
      'Tỉ số phần trăm; Hình hộp chữ nhật, hình lập phương (diện tích xung quanh, toàn phần, thể tích)',
      'Số đo thời gian; Vận tốc, quãng đường, thời gian (chuyển động đều); Biểu đồ hình quạt tròn và xác suất thực nghiệm'
    ],
    '6': [
      'Tập hợp số tự nhiên; Phép tính và lũy thừa số tự nhiên; Tính chia hết, ước chung, bội chung; Hình tam giác đều, hình vuông, lục giác đều',
      'Tập hợp số nguyên và các phép tính; Quy tắc dấu ngoặc; Hình chữ nhật, hình thoi, hình bình hành, hình thang cân; Tính đối xứng',
      'Phân số, so sánh và phép tính phân số; Số thập phân và làm tròn số; Điểm, đường thẳng, tia, đoạn thẳng và trung điểm',
      'Tỉ số và tỉ số phần trăm; Góc và số đo góc; Dữ liệu, bảng thống kê, biểu đồ tranh/cột và xác suất thực nghiệm'
    ],
    '7': [
      'Tập hợp số hữu tỉ và các phép tính; Lũy thừa số hữu tỉ; Góc ở vị trí đặc biệt, tia phân giác và hai đường thẳng song song',
      'Số thực, căn bậc hai số học và giá trị tuyệt đối; Tam giác bằng nhau (c.c.c, c.g.c, g.c.g); Thu thập và biểu diễn dữ liệu (biểu đồ quạt tròn, đoạn thẳng)',
      'Tỉ lệ thức và đại lượng tỉ lệ thuận, tỉ lệ nghịch; Biểu thức đại số và đa thức một biến; Quan hệ giữa góc và cạnh trong tam giác',
      'Phép cộng, trừ, nhân, chia đa thức một biến; Các đường đồng quy trong tam giác; Hình hộp chữ nhật, hình lập phương, lăng trụ đứng; Biến cố và xác suất'
    ],
    '8': [
      'Đơn thức, đa thức nhiều biến và các phép tính; Hằng đẳng thức đáng nhớ; Tứ giác, hình thang cân, hình bình hành',
      'Phân tích đa thức thành nhân tử; Hình chữ nhật, hình thoi, hình vuông; Định lí Thalès và đường trung bình tam giác; Thu thập và phân tích dữ liệu',
      'Phân thức đại số và các phép tính; Phương trình bậc nhất một ẩn và giải bài toán bằng cách lập phương trình; Tam giác đồng dạng',
      'Hàm số bậc nhất và đồ thị y = ax + b; Định lí Pythagore và ứng dụng; Hình chóp tam giác đều, tứ giác đều; Xác suất lí thuyết và thực nghiệm'
    ],
    '9': [
      'Phương trình và hệ hai phương trình bậc nhất hai ẩn; Bất đẳng thức và bất phương trình bậc nhất một ẩn; Tỉ số lượng giác của góc nhọn',
      'Căn bậc hai, căn bậc ba và biến đổi biểu thức chứa căn; Hệ thức giữa cạnh và góc trong tam giác vuông; Đường tròn, dây và tiếp tuyến của đường tròn',
      'Hàm số y = ax² và phương trình bậc hai một ẩn; Định lí Viète; Góc ở tâm, góc nội tiếp và đường tròn ngoại tiếp, nội tiếp tam giác',
      'Tứ giác nội tiếp và đa giác đều; Hình trụ, hình nón, hình cầu; Bảng tần số, tần số tương đối và xác suất của biến cố'
    ]
  },

  // ---- TIẾNG VIỆT (1..5) ----
  tieng_viet: {
    '1': [
      'Đọc hiểu âm, vần, từ ngữ cơ bản; Tập chép câu ngắn đúng cỡ chữ và quy tắc chính tả',
      'Đọc hiểu đoạn văn ngắn về gia đình, trường học; Chính tả nghe – viết và điền vần/âm đầu',
      'Đọc hiểu bài văn ngắn về thiên nhiên, bạn bè; Trả lời câu hỏi và đặt câu đơn giản',
      'Đọc hiểu truyện ngắn, thơ thiếu nhi; Chính tả nghe – viết và viết 2–3 câu về sự việc quen thuộc'
    ],
    '2': [
      'Đọc hiểu văn bản truyện, thơ về tuổi thơ và mái trường; Từ chỉ sự vật, hoạt động; Viết đoạn kể việc làm hằng ngày',
      'Đọc hiểu văn bản về gia đình, thầy cô; Câu giới thiệu, câu nêu hoạt động; Viết bưu thiếp và đoạn tả đồ vật quen thuộc',
      'Đọc hiểu văn bản về bốn mùa, thiên nhiên; Từ chỉ đặc điểm, dấu chấm phẩy; Viết đoạn tả ngắn về cảnh vật, con vật',
      'Đọc hiểu văn bản về quê hương, đất nước; Câu nêu đặc điểm, câu khiến; Viết đoạn văn ngắn kể chuyện hoặc tả cây cối'
    ],
    '3': [
      'Đọc hiểu văn bản về trải nghiệm tuổi thơ và cộng đồng; So sánh, dấu câu; Viết đoạn văn kể lại sự việc',
      'Đọc hiểu truyện, văn bản thông tin về gia đình, quê hương; Từ cùng nghĩa, trái nghĩa; Viết thư hoặc đoạn nêu tình cảm',
      'Đọc hiểu văn bản về thiên nhiên, khám phá; Nhân hóa, câu cảm, câu hỏi; Viết đoạn nêu lí do thích một nhân vật hoặc cảnh đẹp',
      'Đọc hiểu truyện cổ, bài thơ về đất nước và thế giới; Ôn tập từ loại, dấu câu; Viết đoạn văn tưởng tượng hoặc thuật lại hoạt động'
    ],
    '4': [
      'Đọc hiểu truyện, thơ về ước mơ và lòng nhân ái; Danh từ, động từ; Viết bài văn kể lại một câu chuyện đã đọc, đã nghe',
      'Đọc hiểu văn bản thông tin, truyện về nghị lực sống; Tính từ, biện pháp nhân hóa; Viết bài văn thuật lại một sự việc hoặc viết thư',
      'Đọc hiểu văn bản về quê hương, lao động sáng tạo; Chủ ngữ, vị ngữ, trạng ngữ; Viết bài văn miêu tả cây cối',
      'Đọc hiểu văn bản về thế giới xung quanh và hòa bình; Dấu ngoặc kép, dấu gạch ngang; Viết bài văn miêu tả con vật và nêu cảm nghĩ'
    ],
    '5': [
      'Đọc hiểu truyện, thơ về tuổi thơ và thiên nhiên kì thú; Từ đồng nghĩa, từ đa nghĩa; Viết bài văn kể chuyện sáng tạo',
      'Đọc hiểu văn bản về cộng đồng, môi trường; Đại từ, kết từ; Viết bài văn tả phong cảnh thiên nhiên',
      'Đọc hiểu văn bản về lịch sử, truyền thống đất nước; Câu đơn, câu ghép; Viết bài văn tả người thân hoặc thầy cô',
      'Đọc hiểu văn bản nghệ thuật và thông tin tổng hợp; Liên kết câu bằng lặp từ, thay thế; Viết đoạn/bài văn nêu ý kiến về hiện tượng đời sống'
    ]
  },

  // ---- NGỮ VĂN (6..12) ----
  ngu_van: {
    '6': [
      'Đọc hiểu truyện đồng thoại và thơ có yếu tố tự sự, miêu tả; Thực hành tiếng Việt (từ đơn, từ phức, ẩn dụ); Viết bài văn kể lại một trải nghiệm của bản thân',
      'Đọc hiểu truyện cổ tích, truyền thuyết và văn bản kí; Cụm từ và biện pháp tu từ; Viết bài văn kể lại một truyền thuyết/cổ tích hoặc tả cảnh sinh hoạt',
      'Đọc hiểu truyện ngắn hiện đại và văn bản nghị luận xã hội; Từ mượn, mở rộng thành phần câu; Viết bài văn trình bày ý kiến về một hiện tượng đời sống',
      'Đọc hiểu văn bản thông tin thuật lại sự kiện và tác phẩm văn học thiếu nhi; Dấu chấm phẩy, từ đồng âm; Viết biên bản/văn bản thuyết minh thuật lại sự kiện'
    ],
    '7': [
      'Đọc hiểu truyện ngắn và thơ bốn chữ, năm chữ; Mở rộng trạng ngữ, biện pháp nói quá/nói giảm; Viết bài văn kể lại sự việc có thật liên quan đến nhân vật/sự kiện lịch sử',
      'Đọc hiểu tản văn, tùy bút và truyện ngụ ngôn, tục ngữ; Số từ, phó từ, ngữ cảnh; Viết bài văn biểu cảm về con người hoặc sự việc và phân tích đặc điểm nhân vật',
      'Đọc hiểu truyện khoa học viễn tưởng và văn bản nghị luận; Thuật ngữ, liên kết và mạch lạc trong văn bản; Viết bài văn nghị luận về một vấn đề trong đời sống',
      'Đọc hiểu văn bản thông tin giới thiệu quy tắc, luật lệ và thơ tự do; Dấu câu, nghĩa của từ Hán Việt; Viết bài văn thuyết minh về quy tắc trong trò chơi/hoạt động'
    ],
    '8': [
      'Đọc hiểu truyện lịch sử và thơ thất ngôn bát cú/tứ tuyệt Đường luật; Từ tượng hình, từ tượng thanh, đảo ngữ; Viết bài văn kể lại chuyến đi và phân tích một tác phẩm thơ',
      'Đọc hiểu văn bản nghị luận xã hội và truyện cười, hài kịch; Biện pháp tu từ, câu hỏi tu từ, nghĩa tường minh và hàm ý; Viết bài văn nghị luận về một vấn đề của đời sống',
      'Đọc hiểu truyện ngắn hiện đại và thơ tự do; Thành phần biệt lập, câu phủ định/khẳng định; Viết bài văn phân tích một tác phẩm truyện',
      'Đọc hiểu văn bản thông tin giải thích hiện tượng tự nhiên và giới thiệu sách; Lựa chọn trật tự từ; Viết văn bản thuyết minh giải thích hiện tượng tự nhiên'
    ],
    '9': [
      'Đọc hiểu truyện truyền kì, truyện thơ Nôm và thơ song thất lục bát; Điển tích, điển cố, biện pháp chơi chữ; Viết bài văn nghị luận về một vấn đề cần giải quyết trong đời sống',
      'Đọc hiểu văn bản nghị luận văn học và truyện trinh thám; Câu rút gọn, câu đặc biệt, cách dẫn trực tiếp/gián tiếp; Viết bài văn phân tích một tác phẩm văn học (thơ/truyện)',
      'Đọc hiểu bi kịch, kịch hiện đại và văn bản thông tin giới thiệu danh lam thắng cảnh; Biến đổi và mở rộng cấu trúc câu; Viết bài văn thuyết minh về danh lam thắng cảnh/di tích lịch sử',
      'Đọc hiểu thơ hiện đại và tổng hợp văn bản nghệ thuật – nghị luận; Ôn tập tiếng Việt chuẩn thi vào 10; Viết đoạn/bài văn nghị luận văn học và nghị luận xã hội'
    ],
    '10': [
      'Đọc hiểu thần thoại, sử thi và thơ Đường luật/thơ trữ tình hiện đại; Lỗi dùng từ, lỗi trật tự từ; Viết văn bản nghị luận phân tích, đánh giá một tác phẩm truyện hoặc thơ',
      'Đọc hiểu văn bản nghị luận trung đại (Nguyễn Trãi) và sân khấu dân gian (chèo, tuồng); Lỗi về mạch lạc, liên kết; Viết bài luận thuyết phục người khác từ bỏ một thói quen/quan niệm',
      'Đọc hiểu truyện ngắn hiện đại và văn bản thông tin tổng hợp; Sử dụng phương tiện phi ngôn ngữ; Viết báo cáo nghiên cứu hoặc bài luận về bản thân',
      'Đọc hiểu tác phẩm văn học hiện đại (thơ tự do, truyện) và văn bản nghị luận xã hội; Ôn tập thực hành tiếng Việt 10; Viết bài văn nghị luận xã hội và nghị luận văn học'
    ],
    '11': [
      'Đọc hiểu truyện ngắn hiện đại và thơ có yếu tố tượng trưng; Biện pháp lặp cấu trúc, đối; Viết văn bản nghị luận về một tác phẩm truyện hoặc bài thơ',
      'Đọc hiểu truyện thơ Nôm (Truyện Kiều) và văn bản nghị luận văn học/xã hội; Đặc điểm ngôn ngữ nói và ngôn ngữ viết; Viết văn bản nghị luận về một vấn đề xã hội',
      'Đọc hiểu tùy bút, tản văn, truyện kí và bi kịch; Cách giải thích nghĩa của từ và phương tiện phi ngôn ngữ; Viết văn bản thuyết minh có lồng ghép yếu tố miêu tả, tự sự, biểu cảm',
      'Đọc hiểu thơ hiện đại, truyện ngắn và văn bản thông tin; Tổng hợp thực hành tiếng Việt 11; Viết đoạn NLXH 200 chữ và bài văn NLVH phân tích đánh giá tác phẩm'
    ],
    '12': [
      'Đọc hiểu tiểu thuyết hiện đại, truyện ngắn và thơ hiện đại (yếu tố siêu thực, tượng trưng); Ngôn ngữ trang trọng và thân mật; Viết bài văn nghị luận so sánh, đánh giá hai tác phẩm văn học',
      'Đọc hiểu hài kịch, phóng sự, nhật kí và văn bản nghị luận; Biện pháp tu từ nghịch ngữ, nói mỉa; Viết bài văn nghị luận về một vấn đề liên quan đến tuổi trẻ',
      'Đọc hiểu văn chính luận (Hồ Chí Minh) và văn bản thông tin khoa học; Tôn trọng quyền sở hữu trí tuệ, trích dẫn; Viết bài phát biểu trong lễ phát động hoặc thư trao đổi công việc',
      'Đọc hiểu tổng hợp ngữ liệu ngoài SGK (thơ, truyện, nghị luận, thông tin) theo cấu trúc thi TN THPT 2025+; Viết đoạn văn NLXH/NLVH (200 chữ) và bài văn nghị luận (600 chữ)'
    ]
  },

  // ---- TIẾNG ANH (1..12) ----
  tieng_anh: {
    '1': [
      'Phonics & Vocabulary (Letters A–D: Greetings, Classroom, Colours); Listening & Matching pictures',
      'Vocabulary & Sentence Patterns (Letters E–H: Family, Numbers 1–10, Animals); Simple Q&A',
      'Phonics & Vocabulary (Letters I–M: Food, Toys, Body parts); Picture reading & tracing words',
      'Review Units 9–16 (Letters N–Z: Garden, Zoo, Daily activities); Reading short phrases & simple writing'
    ],
    '2': [
      'Phonics & Vocabulary (Birthday party, Backyard, Countryside); Simple structures (There is/are, I like...)',
      'Vocabulary & Structures (At the seaside, In the classroom, On the farm); Reading short sentences',
      'Phonics & Vocabulary (In the kitchen, At the village, At the grocery store); Asking about quantity & location',
      'Review Units 9–16 (At the zoo, At the campsite, Around town); Reading comprehension & guided word writing'
    ],
    '3': [
      'Phonics, Vocabulary & Structures (Hello, Our names, Our friends, Our bodies, My hobbies)',
      'Vocabulary & Grammar (Our school, Classroom instructions, My school things, Colours, Break time activities)',
      'Vocabulary & Structures (My family, Jobs, My house, My bedroom, At the dining table)',
      'Vocabulary, Reading & Writing (My pets, Our toys, Playing and doing, Outdoor activities, At the zoo)'
    ],
    '4': [
      'Phonics, Vocabulary & Grammar (My friends, Time and daily routines, My week, My birthday party, Things we can do)',
      'Vocabulary & Structures (Our school facilities, Our timetables, My favourite subjects, Our sports day, Our summer holidays)',
      'Vocabulary & Grammar (My home, Jobs, Appearance, Daily activities, My family’s weekends)',
      'Vocabulary, Reading & Writing (Weather, In the city, At the shopping centre, The animal world, At summer camp)'
    ],
    '5': [
      'Phonetics, Vocabulary & Grammar (All about me, Our homes, My foreign friends, Our free-time activities, My future job)',
      'Vocabulary & Structures (Our school rooms, Our favourite school activities, In our classroom, Our outdoor activities, Our school trip)',
      'Vocabulary & Grammar (Family time, Our Tet holiday, Our special days, Staying healthy, Our health)',
      'Vocabulary, Reading & Writing (Seasons and the weather, Stories for children, Means of transport, Places of interest, Our summer holidays)'
    ],
    '6': [
      'Phonetics, Vocabulary & Grammar (My New School, My House, My Friends — Present Simple, Possessive case, Present Continuous)',
      'Vocabulary, Reading & Writing (My Neighbourhood, Natural Wonders of Viet Nam, Our Tet Holiday — Comparatives, Must/Should)',
      'Phonetics, Vocabulary & Grammar (Television, Sports and Games, Cities of the World — Wh-questions, Past Simple, Possessive pronouns)',
      'Vocabulary, Reading & Writing (Our Houses in the Future, Our Greener World, Robots — Future Simple, First Conditional, Superlatives)'
    ],
    '7': [
      'Phonetics, Vocabulary & Grammar (Hobbies, Healthy Living, Community Service — Present Simple, Simple sentences, Past Simple)',
      'Vocabulary, Reading & Writing (Music and Arts, Food and Drink, A Visit to a School — Comparisons, Quantifiers, Prepositions of time/place)',
      'Phonetics, Vocabulary & Grammar (Traffic, Films, Festivals around the World — Should/Shouldn’t, Although/However, Yes/No questions)',
      'Vocabulary, Reading & Writing (Energy Sources, Travelling in the Future, English-speaking Countries — Present Continuous, Future Simple, Articles)'
    ],
    '8': [
      'Phonetics, Vocabulary & Grammar (Leisure Time, Life in the Countryside, Teenagers — Verbs of liking, Comparative adverbs, Compound sentences)',
      'Vocabulary, Reading & Writing (Ethnic Groups of Viet Nam, Our Customs and Traditions, Lifestyles — Articles, Zero/First Conditional)',
      'Phonetics, Vocabulary & Grammar (Environmental Protection, Shopping, Natural Disasters — Complex sentences, Adverbs of frequency, Past Continuous)',
      'Vocabulary, Reading & Writing (Communication in the Future, Science and Technology, Life on Other Planets — Prepositions, Reported Speech)'
    ],
    '9': [
      'Phonetics, Vocabulary & Grammar (Local Community, City Life, Healthy Living for Teens — Question words + to-inf, Phrasal verbs, Double comparatives, Modals)',
      'Vocabulary, Reading & Writing (Remembering the Past, Our Experiences, Vietnamese Lifestyle: Then and Now — Past Continuous, Wish, Present Perfect)',
      'Phonetics, Vocabulary & Grammar (Natural Wonders of the World, Tourism, World Englishes — Reported Yes/No questions, Relative pronouns/clauses)',
      'Vocabulary, Reading & Writing (Planet Earth, Electronic Devices, Career Choices — Non-defining relative clauses, Suggest/Advise, Adverbial clauses)'
    ],
    '10': [
      'Phonetics, Vocabulary & Grammar (Family Life, Humans and the Environment, Music — Present Simple vs Continuous, Passive Voice, To-infinitives)',
      'Vocabulary, Reading & Writing (For a Better Community, Inventions — Past Simple vs Past Continuous, Present Perfect, Gerunds & Infinitives)',
      'Phonetics, Vocabulary & Grammar (Gender Equality, Viet Nam and International Organisations, New Ways to Learn — Passive modals, Comparatives/Superlatives, Relative clauses)',
      'Vocabulary, Reading & Writing (Protecting the Environment, Ecotourism — Reported Speech, Conditional sentences Type 1 & Type 2)'
    ],
    '11': [
      'Phonetics, Vocabulary & Grammar (A Long and Healthy Life, The Generation Gap, Cities of the Future — Past Simple vs Present Perfect, Modal verbs, Stative verbs)',
      'Vocabulary, Reading & Writing (ASEAN and Viet Nam, Global Warming — Gerunds as subjects/objects, Present & Past Participle clauses)',
      'Phonetics, Vocabulary & Grammar (Preserving Our Heritage, Education Options for School-leavers, Becoming Independent — To-infinitive clauses, Perfect gerunds, Cleft sentences)',
      'Vocabulary, Reading & Writing (Social Issues, The Ecosystem — Linking words and phrases, Compound nouns, Integrated Reading & Writing)'
    ],
    '12': [
      'Phonetics, Vocabulary & Grammar (Life Stories We Admire, A Multicultural World, Green Living — Past Simple vs Past Continuous, Articles, Verbs with prepositions)',
      'Vocabulary, Reading & Writing (Urbanisation, The World of Work — Present Perfect, Double comparatives, Compound & Complex sentences)',
      'Phonetics, Vocabulary & Grammar (Artificial Intelligence, The World of Mass Media, Wildlife Conservation — Active/Passive causatives, Adverbial clauses of manner/condition)',
      'Vocabulary, Reading & Writing (Career Paths, Lifelong Learning — Phrasal verbs, Reported speech for orders/requests, Mock Exam Format 2025+)'
    ]
  },

  // ---- TỰ NHIÊN VÀ XÃ HỘI (1..3) ----
  tn_xh: {
    '1': [
      'Gia đình và ngôi nhà của em; Đồ dùng trong nhà và giữ an toàn khi ở nhà',
      'Trường học và lớp học của em; Cộng đồng nơi em sống và tham gia giao thông an toàn',
      'Thực vật và động vật xung quanh em; Chăm sóc, bảo vệ cây trồng và vật nuôi',
      'Cơ thể người và các giác quan; Giữ gìn sức khỏe; Trái Đất và bầu trời (ngày, đêm, thời tiết)'
    ],
    '2': [
      'Các thế hệ trong gia đình và nghề nghiệp của người lớn; Phòng tránh ngộ độc khi ở nhà và giữ vệ sinh nhà ở',
      'Các sự kiện ở trường học và an toàn khi ở trường; Mua bán hàng hóa và phương tiện, đường giao thông',
      'Môi trường sống của thực vật và động vật; Bảo vệ môi trường sống của sinh vật',
      'Cơ quan vận động, hô hấp, bài tiết nước tiểu; Các mùa trong năm và một số thiên tai thường gặp'
    ],
    '3': [
      'Họ hàng nội, ngoại và kỉ niệm gia đình; Phòng cháy khi ở nhà và giữ vệ sinh xung quanh nhà',
      'Truyền thống trường học và giữ an toàn, vệ sinh ở trường; Hoạt động sản xuất, di tích lịch sử – văn hóa địa phương',
      'Các bộ phận của thực vật, động vật và chức năng của chúng; Sử dụng hợp lí thực vật, động vật',
      'Cơ quan tiêu hóa, tuần hoàn, thần kinh; Chăm sóc sức khỏe; Phương hướng, bề mặt Trái Đất, Mặt Trời và Mặt Trăng'
    ]
  },

  // ---- KHOA HỌC (4..5) ----
  khoa_hoc: {
    '4': [
      'Chất: Tính chất và vai trò của nước, sự chuyển thể của nước; Không khí, thành phần và bảo vệ bầu không khí',
      'Năng lượng: Ánh sáng và sự truyền ánh sáng; Âm thanh và phòng chống ô nhiễm tiếng ồn; Nhiệt độ và sự truyền nhiệt',
      'Thực vật và động vật: Nhu cầu sống của thực vật, động vật; Chăm sóc cây trồng, vật nuôi; Nấm và ứng dụng của nấm',
      'Con người và sức khỏe: Các nhóm chất dinh dưỡng, chế độ ăn cân bằng, phòng bệnh do thiếu/thừa dinh dưỡng; Chuỗi thức ăn trong tự nhiên'
    ],
    '5': [
      'Chất: Đất và bảo vệ môi trường đất; Hỗn hợp và dung dịch; Sự biến đổi trạng thái và biến đổi hóa học của chất',
      'Năng lượng: Năng lượng chất đốt, năng lượng mặt trời, gió, nước chảy; Mạch điện đơn giản và sử dụng điện an toàn, tiết kiệm',
      'Thực vật và động vật: Sự sinh sản của thực vật có hoa; Sự sinh sản của động vật; Vi khuẩn và phòng tránh bệnh do vi khuẩn',
      'Con người và sức khỏe: Sự hình thành cơ thể người, các giai đoạn phát triển, chăm sóc sức khỏe tuổi dậy thì; Sinh vật và môi trường'
    ]
  },

  // ---- KHOA HỌC TỰ NHIÊN (6..9) ----
  khtn: {
    '6': [
      'Mở đầu KHTN & An toàn phòng thực hành; Các phép đo (chiều dài, khối lượng, thời gian, nhiệt độ); Các thể của chất và Oxygen – Không khí',
      'Một số vật liệu, nhiên liệu, nguyên liệu, lương thực; Hỗn hợp, chất tinh khiết, dung dịch và tách chất; Tế bào – đơn vị cơ sở của sự sống',
      'Từ tế bào đến cơ thể; Đa dạng thế giới sống (Virus, Vi khuẩn, Nguyên sinh vật, Nấm, Thực vật, Động vật) và bảo vệ đa dạng sinh học',
      'Lực và chuyển động (Lực hấp dẫn, ma sát, biến dạng lò xo); Năng lượng và chuyển hóa năng lượng; Trái Đất và bầu trời (Hệ Mặt Trời, Ngân Hà)'
    ],
    '7': [
      'Nguyên tử, nguyên tố hóa học và sơ lược bảng tuần hoàn; Phân tử, đơn chất, hợp chất, liên kết hóa học và hóa trị',
      'Tốc độ và đồ thị quãng đường – thời gian; Âm thanh (sóng âm, độ cao, độ to, phản xạ âm); Ánh sáng (sự truyền thẳng, phản xạ ánh sáng)',
      'Từ trường, nam châm và nam châm điện; Trao đổi chất và chuyển hóa năng lượng ở sinh vật (quang hợp, hô hấp tế bào)',
      'Trao đổi nước và chất dinh dưỡng ở thực vật, động vật; Cảm ứng, sinh trưởng, phát triển và sinh sản ở sinh vật'
    ],
    '8': [
      'Biến đổi vật lí – hóa học; Phản ứng hóa học, định luật bảo toàn khối lượng, mol và tỉ khối khí; Dung dịch và tốc độ phản ứng',
      'Acid – Base – Thang pH – Oxide – Muối và phân bón hóa học; Khối lượng riêng, áp suất chất rắn/lỏng/khí và lực đẩy Archimedes',
      'Tác dụng làm quay của lực (Moment lực, đòn bẩy); Điện (dòng điện, mạch điện, tác dụng của dòng điện); Nhiệt (năng lượng nhiệt, truyền nhiệt)',
      'Sinh học cơ thể người (hệ vận động, tiêu hóa, tuần hoàn, hô hấp, bài tiết, thần kinh, nội tiết, sinh sản); Sinh thái học (quần thể, quần xã, hệ sinh thái)'
    ],
    '9': [
      'Năng lượng cơ học (động năng, thế năng, cơ năng, công, công suất); Ánh sáng (khúc xạ ánh sáng, tán sắc, thấu kính); Điện (định luật Ohm, đoạn mạch nối tiếp/song song, công suất điện)',
      'Điện từ (cảm ứng điện từ, dòng điện xoay chiều); Tính chất chung của kim loại, dãy hoạt động hóa học, tách kim loại và hợp kim; Phi kim',
      'Giới thiệu hợp chất hữu cơ, Hydrocarbon (Alkane, Alkene) và nguồn nhiên liệu; Ethylic alcohol, Acetic acid, Lipid, Carbohydrate, Protein, Polymer',
      'Khai thác tài nguyên vỏ Trái Đất; Di truyền học Mendel, DNA, RNA, Protein, đột biến, nhiễm sắc thể và di truyền người; Tiến hóa'
    ]
  },

  // ---- VẬT LÍ (10..12) ----
  vat_li: {
    '10': [
      'Làm quen với Vật lí & Sai số phép đo; Động học (độ dịch chuyển, vận tốc, đồ thị độ dịch chuyển – thời gian, chuyển động biến đổi đều, rơi tự do, chuyển động ném)',
      'Động lực học: Tổng hợp và phân tích lực; Ba định luật Newton; Lực hấp dẫn, trọng lực, lực căng, lực ma sát, lực cản chất lưu và chuyển động thẳng biến đổi',
      'Moment lực và cân bằng vật rắn; Năng lượng, công cơ học, công suất, động năng, thế năng, định luật bảo toàn cơ năng và hiệu suất',
      'Động lượng, định luật bảo toàn động lượng và va chạm; Chuyển động tròn đều và lực hướng tâm; Biến dạng của vật rắn và định luật Hooke'
    ],
    '11': [
      'Dao động điều hòa: Mô tả dao động, phương trình li độ – vận tốc – gia tốc; Năng lượng dao động; Dao động tắt dần, cưỡng bức và cộng hưởng',
      'Sóng: Mô tả sóng, sóng dọc – sóng ngang, sóng điện từ; Giao thoa sóng ánh sáng và sóng cơ; Sóng dừng trên dây',
      'Điện trường: Lực tương tác tĩnh điện (Định luật Coulomb); Điện trường, cường độ điện trường, điện thế, hiệu điện thế; Tụ điện và năng lượng tụ điện',
      'Dòng điện, mạch điện: Cường độ dòng điện, điện trở, định luật Ohm; Nguồn điện, suất điện động và điện trở trong; Năng lượng và công suất điện'
    ],
    '12': [
      'Vật lí nhiệt: Cấu trúc chất, sự chuyển thể, nội năng, định luật I nhiệt động lực học; Nhiệt dung riêng, nhiệt nóng chảy riêng, nhiệt hóa hơi riêng',
      'Khí lí tưởng: Mô hình động học phân tử; Các định luật Boyle, Charles, phương trình trạng thái khí lí tưởng; Áp suất khí theo mô hình động học',
      'Từ trường: Từ trường, lực từ tác dụng lên dây dẫn mang dòng điện; Cảm ứng điện từ (định luật Faraday, Lenz); Đại cương dòng điện xoay chiều và sóng điện từ',
      'Vật lí hạt nhân: Cấu trúc hạt nhân, độ hụt khối, năng lượng liên kết; Phản ứng hạt nhân, phân hạch, nhiệt hạch; Hiện tượng phóng xạ và ứng dụng'
    ]
  },

  // ---- HÓA HỌC (10..12) ----
  hoa_hoc: {
    '10': [
      'Cấu tạo nguyên tử (hạt cơ bản, đồng vị, orbital nguyên tử, cấu hình electron); Bảng tuần hoàn các nguyên tố hóa học và định luật tuần hoàn',
      'Liên kết hóa học (quy tắc octet, liên kết ion, cộng hóa trị, liên kết hydrogen và tương tác van der Waals); Phản ứng oxi hóa – khử',
      'Năng lượng hóa học (biến thiên enthalpy phản ứng, tính ΔrH theo nhiệt tạo thành và năng lượng liên kết); Tốc độ phản ứng hóa học',
      'Nguyên tố nhóm VIIA (Halogen): Đặc điểm cấu tạo, tính chất vật lí – hóa học đơn chất halogen; Hydrogen halide và muối halide'
    ],
    '11': [
      'Cân bằng hóa học: Phản ứng thuận nghịch, hằng số cân bằng Kc, nguyên lí chuyển dịch cân bằng Le Chatelier; Cân bằng trong dung dịch nước, pH và chuẩn độ acid – base',
      'Nitrogen và Sulfur: Đơn chất nitrogen, ammonia, muối ammonium, nitric acid và hiện tượng phú dưỡng; Sulfur, sulfur dioxide, sulfuric acid và muối sulfate',
      'Đại cương hóa học hữu cơ (phân tích nguyên tố, công thức phân tử, cấu tạo, đồng đẳng, đồng phân); Hydrocarbon (Alkane, Alkene, Alkyne, Arene)',
      'Dẫn xuất halogen – Alcohol – Phenol; Hợp chất carbonyl (Aldehyde – Ketone) và Carboxylic acid'
    ],
    '12': [
      'Ester – Lipid (xà phòng và chất giặt rửa); Carbohydrate (Glucose, Fructose, Saccharose, Maltose, Tinh bột, Cellulose)',
      'Hợp chất chứa nitrogen: Amine, Amino acid, Peptide, Protein và Enzyme; Polymer và vật liệu polymer (chất dẻo, tơ, cao su, keo dán)',
      'Pin điện và điện phân: Thế điện cực chuẩn, nguồn điện hóa học (pin Galvani, acquy); Nguyên tắc và ứng dụng của sự điện phân',
      'Đại cương về kim loại (cấu tạo, tính chất, tách kim loại, hợp kim, ăn mòn); Nguyên tố nhóm IA, IIA; Sơ lược dãy kim loại chuyển tiếp thứ nhất và phức chất'
    ]
  },

  // ---- SINH HỌC (10..12) ----
  sinh_hoc: {
    '10': [
      'Giới thiệu chung về thế giới sống & các cấp độ tổ chức sống; Thành phần hóa học của tế bào (nước, carbohydrate, lipid, protein, nucleic acid)',
      'Cấu trúc tế bào nhân sơ và tế bào nhân thực; Trao đổi chất qua màng sinh chất (vận chuyển thụ động, chủ động, xuất nhập bào)',
      'Chuyển hóa năng lượng trong tế bào (ATP, enzyme, hô hấp tế bào, quang hợp); Thông tin giữa các tế bào và chu kì tế bào, nguyên phân, giảm phân',
      'Sinh học vi sinh vật (chuyển hóa vật chất, sinh trưởng, ứng dụng vi sinh vật) và Virus (cấu tạo, chu trình nhân lên, phòng chống bệnh do virus)'
    ],
    '11': [
      'Trao đổi chất và chuyển hóa năng lượng ở thực vật: Trao đổi nước và khoáng, quang hợp ở thực vật (C3, C4, CAM), hô hấp ở thực vật',
      'Trao đổi chất và chuyển hóa năng lượng ở động vật: Dinh dưỡng và tiêu hóa, hô hấp, tuần hoàn máu, miễn dịch và bài tiết – cân bằng nội môi',
      'Cảm ứng ở sinh vật (cảm ứng ở thực vật và động vật, tập tính); Sinh trưởng và phát triển ở thực vật, động vật và các nhân tố ảnh hưởng',
      'Sinh sản ở thực vật (vô tính, hữu tính) và sinh sản ở động vật; Điều hòa sinh sản và ứng dụng công nghệ sinh học trong thực tiễn'
    ],
    '12': [
      'Di truyền phân tử: DNA và cơ chế tái bản DNA; Gene, phiên mã, dịch mã và điều hòa biểu hiện gene (Operon Lac); Đột biến gene và công nghệ gene',
      'Nhiễm sắc thể và di truyền học Mendel: Cấu trúc NST, đột biến NST; Các quy luật di truyền (phân li, phân li độc lập, tương tác gene, liên kết gene, hoán vị gene, di truyền liên kết giới tính)',
      'Di truyền quần thể (định luật Hardy–Weinberg) và Di truyền học người; Tiến hóa (bằng chứng tiến hóa, học thuyết Darwin, thuyết tiến hóa tổng hợp hiện đại, phát sinh sự sống)',
      'Sinh thái học và môi trường: Môi trường và nhân tố sinh thái; Sinh thái học quần thể, quần xã sinh vật, hệ sinh thái, sinh quyển và sinh thái học phục hồi – bảo tồn'
    ]
  },

  // ---- LỊCH SỬ VÀ ĐỊA LÍ (4..9) ----
  lich_su_dia_li: {
    '4': [
      'Làm quen với phương tiện học tập môn Lịch sử và Địa lí; Địa phương em; Thiên nhiên, dân cư và lịch sử vùng Trung du và miền núi Bắc Bộ',
      'Đồng bằng Bắc Bộ: Thiên nhiên, dân cư, hoạt động sản xuất; Sông Hồng và văn minh sông Hồng; Thăng Long – Hà Nội và Văn Miếu – Quốc Tử Giám',
      'Duyên hải miền Trung: Thiên nhiên, dân cư, hoạt động sản xuất; Cố đô Huế và Phố cổ Hội An; Tây Nguyên: Thiên nhiên, văn hóa Cồng chiêng',
      'Nam Bộ: Thiên nhiên, dân cư, hoạt động sản xuất; Thành phố Hồ Chí Minh, Địa đạo Củ Chi và Biển đảo Việt Nam'
    ],
    '5': [
      'Đất nước và con người Việt Nam: Vị trí địa lí, lãnh thổ, địa hình, khí hậu, sông ngòi, tài nguyên; Dân số và các dân tộc Việt Nam',
      'Những quốc gia đầu tiên trên lãnh thổ Việt Nam (Văn Lang – Âu Lạc, Phù Nam, Chăm-pa); Xây dựng và bảo vệ đất nước (Triều Lý, Trần, Hậu Lê, Nguyễn)',
      'Cách mạng tháng Tám 1945, Chiến dịch Điện Biên Phủ 1954, Chiến dịch Hồ Chí Minh 1975 và công cuộc Đổi mới đất nước',
      'Các nước láng giềng (Trung Quốc, Lào, Campuchia) và ASEAN; Các châu lục, đại dương trên thế giới và chung tay xây dựng thế giới xanh – sạch – đẹp'
    ],
    '6': [
      'Lịch sử: Khái niệm lịch sử, cách tính thời gian, xã hội nguyên thủy và các quốc gia cổ đại phương Đông (Ai Cập, Lưỡng Hà, Ấn Độ, Trung Quốc); Địa lí: Bản đồ, kinh vĩ độ, Trái Đất trong hệ Mặt Trời',
      'Lịch sử: Hy Lạp, La Mã cổ đại và các vương quốc Đông Nam Á cổ đại; Địa lí: Chuyển động tự quay quanh trục và quanh Mặt Trời của Trái Đất, cấu tạo bên trong Trái Đất',
      'Lịch sử: Thời kì Bắc thuộc và các cuộc đấu tranh giành độc lập (Hai Bà Trưng, Bà Triệu, Lý Bí, Ngô Quyền); Địa lí: Các dạng địa hình, khoáng sản, khí quyển, thời tiết và khí hậu',
      'Lịch sử: Bước ngoặt đầu thế kỉ X và nền văn hóa Chăm-pa, Phù Nam; Địa lí: Thủy quyển (sông, hồ, biển, đại dương), đất, sinh vật và con người với thiên nhiên'
    ],
    '7': [
      'Lịch sử: Tây Âu trung đại, các cuộc phát kiến địa lí, Văn hóa Phục hưng và Trung Quốc, Ấn Độ phong kiến; Địa lí: Vị trí, tự nhiên, dân cư và kinh tế châu Âu',
      'Lịch sử: Các vương quốc phong kiến Đông Nam Á và nước Đại Việt thời Ngô – Đinh – Tiền Lê – Lý; Địa lí: Vị trí, tự nhiên, dân cư, kinh tế châu Á',
      'Lịch sử: Nước Đại Việt thời Trần (ba lần kháng chiến chống Mông – Nguyên), thời Hồ và khởi nghĩa Lam Sơn; Địa lí: Vị trí, tự nhiên, dân cư và vấn đề môi trường châu Phi',
      'Lịch sử: Nước Đại Việt thời Lê sơ và vùng đất phía Nam từ thế kỉ XVI đến đầu thế kỉ XVIII; Địa lí: Châu Mĩ, châu Đại Dương và châu Nam Cực'
    ],
    '8': [
      'Lịch sử: Các cuộc cách mạng tư sản châu Âu – Bắc Mĩ và Cách mạng công nghiệp; Địa lí: Vị trí địa lí, phạm vi lãnh thổ, địa hình và khoáng sản Việt Nam',
      'Lịch sử: Đông Nam Á nửa sau thế kỉ XVI – XIX và xung đột Nam – Bắc triều, Trịnh – Nguyễn, phong trào Tây Sơn; Địa lí: Khí hậu và thủy văn Việt Nam',
      'Lịch sử: Châu Âu, nước Mĩ, châu Á thế kỉ XVIII – đầu XX và Chiến tranh thế giới thứ nhất; Địa lí: Thổ nhưỡng và sinh vật Việt Nam',
      'Lịch sử: Việt Nam nửa đầu thế kỉ XIX (nhà Nguyễn) và kháng chiến chống thực dân Pháp (1858–1884), phong trào Cần vương; Địa lí: Biển đảo Việt Nam'
    ],
    '9': [
      'Lịch sử: Thế giới 1918–1945 (Nước Nga Xô viết, châu Âu, châu Á, Chiến tranh thế giới thứ hai); Địa lí: Dân cư, lao động và phân bố dân cư Việt Nam',
      'Lịch sử: Việt Nam 1918–1945 (Phong trào dân tộc dân chủ, Đảng Cộng sản Việt Nam ra đời, Cách mạng tháng Tám 1945); Địa lí: Địa lí các ngành kinh tế (Nông – Lâm – Thủy sản, Công nghiệp, Dịch vụ)',
      'Lịch sử: Thế giới từ 1945 đến 1991 (Chiến tranh lạnh, Liên Xô, Mĩ, Tây Âu, Nhật Bản, Trung Quốc, Đông Nam Á); Địa lí: Trung du và miền núi Bắc Bộ, Đồng bằng sông Hồng, Bắc Trung Bộ',
      'Lịch sử: Việt Nam từ 1945 đến nay (Kháng chiến chống Pháp, chống Mĩ, công cuộc Đổi mới); Địa lí: Duyên hải Nam Trung Bộ, Tây Nguyên, Đông Nam Bộ, Đồng bằng sông Cửu Long và kinh tế biển đảo'
    ]
  },

  // ---- LỊCH SỬ THPT (10..12) ----
  lich_su: {
    '10': [
      'Lịch sử và Sử học (hiện thực lịch sử, tri thức lịch sử, vai trò của Sử học và bảo tồn di sản); Một số nền văn minh thế giới thời cổ – trung đại (Ai Cập, Trung Hoa, Ấn Độ)',
      'Văn minh Hy Lạp – La Mã cổ đại và Văn minh thời Phục hưng; Các cuộc cách mạng công nghiệp trong lịch sử thế giới (lần 1, 2, 3, 4)',
      'Văn minh Đông Nam Á thời cổ – trung đại; Một số nền văn minh trên đất nước Việt Nam (Văn Lang – Âu Lạc, Chăm-pa, Phù Nam)',
      'Văn minh Đại Việt (cơ sở hình thành, thành tựu tiêu biểu); Cộng đồng các dân tộc Việt Nam và khối đại đoàn kết dân tộc'
    ],
    '11': [
      'Cách mạng tư sản và sự phát triển của chủ nghĩa tư bản (từ tự do cạnh tranh đến độc quyền và hiện đại); Chủ nghĩa xã hội từ năm 1917 đến nay',
      'Quá trình giành độc lập dân tộc của các quốc gia Đông Nam Á và hành trình phát triển của Đông Nam Á sau độc lập',
      'Chiến tranh bảo vệ Tổ quốc và chiến tranh giải phóng dân tộc trong lịch sử Việt Nam trước Cách mạng tháng Tám 1945 (Bạch Đằng, Chi Lăng, Ngọc Hồi – Đống Đa...)',
      'Một số cuộc cải cách lớn trong lịch sử Việt Nam (Hồ Quý Ly, Lê Thánh Tông, Minh Mạng); Lịch sử bảo vệ chủ quyền, quyền và lợi ích hợp pháp của Việt Nam ở Biển Đông'
    ],
    '12': [
      'Thế giới trong và sau Chiến tranh lạnh (Liên hợp quốc, Trật tự hai cực Ianta, Trật tự đa cực); ASEAN: Những chặng đường lịch sử và Cộng đồng ASEAN',
      'Cách mạng tháng Tám 1945, Chiến tranh giải phóng dân tộc và chiến tranh bảo vệ Tổ quốc (1945–1975 và bảo vệ biên giới Tây Nam, phía Bắc, Biển Đông)',
      'Công cuộc Đổi mới ở Việt Nam từ năm 1986 đến nay (đường lối, thành tựu, bài học kinh nghiệm)',
      'Lịch sử đối ngoại của Việt Nam thời cận – hiện đại; Hồ Chí Minh trong lịch sử Việt Nam (tiểu sử, sự nghiệp, di sản)'
    ]
  },

  // ---- ĐỊA LÍ THPT (10..12) ----
  dia_li: {
    '10': [
      'Sử dụng bản đồ và hệ thống thông tin địa lí (GIS); Trái Đất, thạch quyển, nội lực và ngoại lực; Khí quyển, nhiệt độ, khí áp, gió và mưa',
      'Thủy quyển (nước trên lục địa, biển và đại dương); Sinh quyển, đất và quy luật thống nhất – hoàn chỉnh, quy luật địa đới, phi địa đới',
      'Địa lí dân cư (quy mô, cơ cấu, phân bố dân cư, đô thị hóa); Nguồn lực phát triển kinh tế và cơ cấu nền kinh tế',
      'Địa lí các ngành kinh tế (Nông – Lâm – Thủy sản, Công nghiệp, Dịch vụ); Môi trường, tài nguyên thiên nhiên và phát triển bền vững'
    ],
    '11': [
      'Một số vấn đề về kinh tế – xã hội thế giới (phân hóa trình độ phát triển, toàn cầu hóa, khu vực hóa, an ninh toàn cầu)',
      'Địa lí khu vực: Khu vực Mĩ La-tinh, Liên minh châu Âu (EU) và Khu vực Đông Nam Á (ASEAN)',
      'Địa lí khu vực & quốc gia: Khu vực Tây Nam Á, Hợp chúng quốc Hoa Kì và Liên bang Nga',
      'Địa lí các quốc gia lớn: Nhật Bản, Cộng hòa Nhân dân Trung Hoa, Ô-xtrây-li-a và Cộng hòa Nam Phi'
    ],
    '12': [
      'Địa lí tự nhiên Việt Nam: Vị trí địa lí, phạm vi lãnh thổ; Thiên nhiên nhiệt đới ẩm gió mùa, phân hóa đa dạng; Sử dụng hợp lí tài nguyên và phòng chống thiên tai',
      'Địa lí dân cư và chuyển dịch cơ cấu kinh tế Việt Nam; Địa lí ngành Nông nghiệp, Lâm nghiệp, Thủy sản',
      'Địa lí ngành Công nghiệp (cơ cấu, các ngành trọng điểm, tổ chức lãnh thổ) và ngành Dịch vụ (GTVT, bưu chính viễn thông, thương mại, du lịch)',
      'Địa lí các vùng kinh tế Việt Nam (7 vùng kinh tế – xã hội), kinh tế biển đảo và định hướng phát triển các vùng động lực'
    ]
  },

  // ---- ĐẠO ĐỨC (1..5) ----
  dao_duc: {
    '1': [
      'Mái ấm gia đình, yêu thương người thân; Quan tâm, chăm sóc ông bà, cha mẹ và lễ phép với người lớn',
      'Tự giác làm việc của mình; Thật thà và sinh hoạt nền nếp ở nhà, ở trường',
      'Chăm sóc, bảo vệ bản thân và phòng tránh tai nạn thương tích trong sinh hoạt hằng ngày',
      'Thực hiện nội quy trường lớp; Đoàn kết, chia sẻ và cư xử thân thiện với bạn bè'
    ],
    '2': [
      'Quý trọng thời gian; Nhận lỗi và sửa lỗi; Bảo quản đồ dùng cá nhân và gia đình',
      'Kính trọng thầy giáo, cô giáo và yêu quý bạn bè; Quý trọng người lao động',
      'Thể hiện cảm xúc tích cực và kiểm soát cảm xúc tiêu cực; Tìm kiếm sự hỗ trợ khi gặp khó khăn',
      'Tuân thủ quy định nơi công cộng và giữ gìn vệ sinh môi trường xung quanh'
    ],
    '3': [
      'Chào cờ và hát Quốc ca; Em yêu Tổ quốc Việt Nam; Quan tâm đến hàng xóm láng giềng',
      'Ham học hỏi; Giữ lời hứa; Tích cực hoàn thành nhiệm vụ học tập và rèn luyện',
      'Khám phá bản thân; Xử lí bất hòa với bạn bè và ứng xử văn minh trong giao tiếp',
      'Tuân thủ quy tắc an toàn giao thông và bảo vệ cây xanh, môi trường sống'
    ],
    '4': [
      'Biết ơn người lao động; Cảm thông, giúp đỡ người gặp khó khăn; Yêu lao động',
      'Tôn trọng tài sản của người khác; Bảo vệ của công; Thiết lập và duy trì quan hệ bạn bè tốt đẹp',
      'Quý trọng đồng tiền và chi tiêu tiết kiệm; Quyền và bổn phận cơ bản của trẻ em',
      'Tôn trọng sự khác biệt của người khác và tích cực tham gia hoạt động cộng đồng'
    ],
    '5': [
      'Biết ơn những người có công với quê hương, đất nước; Tôn trọng sự khác biệt giữa các dân tộc và văn hóa',
      'Vượt khó trong học tập và cuộc sống; Bảo vệ cái đúng, cái tốt',
      'Bảo vệ môi trường sống; Lập kế hoạch cá nhân và quản lí thời gian hiệu quả',
      'Phòng tránh xâm hại; Sử dụng tiền hợp lí và thực hiện bổn phận công dân nhỏ tuổi'
    ]
  },

  // ---- GIÁO DỤC CÔNG DÂN THCS (6..9) ----
  gdcd: {
    '6': [
      'Tự hào về truyền thống gia đình, dòng họ; Yêu thương con người; Siêng năng, kiên trì',
      'Tôn trọng sự thật; Tự lập; Tự nhận thức bản thân và rèn luyện kĩ năng ứng phó tình huống nguy hiểm',
      'Tiết kiệm; Công dân nước Cộng hòa xã hội chủ nghĩa Việt Nam',
      'Quyền và nghĩa vụ cơ bản của công dân; Quyền cơ bản của trẻ em theo luật Việt Nam và Công ước quốc tế'
    ],
    '7': [
      'Tự hào về truyền thống quê hương; Quan tâm, cảm thông và chia sẻ; Học tập tự giác, tích cực',
      'Giữ chữ tín; Bảo tồn di sản văn hóa; Ứng phó với tâm lí căng thẳng trong học tập và đời sống',
      'Phòng, chống bạo lực học đường; Quản lí tiền hiệu quả ở lứa tuổi học sinh',
      'Phòng, chống tệ nạn xã hội và trách nhiệm của học sinh trong tuân thủ pháp luật'
    ],
    '8': [
      'Tự hào về truyền thống dân tộc Việt Nam; Tôn trọng sự đa dạng của các dân tộc; Lao động cần cù, sáng tạo',
      'Bảo vệ lẽ phải; Bảo vệ môi trường và tài nguyên thiên nhiên; Xác định mục tiêu cá nhân',
      'Phòng, chống bạo lực gia đình; Lập kế hoạch chi tiêu cá nhân hợp lí',
      'Phòng ngừa tai nạn vũ khí, cháy, nổ và các chất độc hại; Quyền và nghĩa vụ lao động của công dân'
    ],
    '9': [
      'Sống có lí tưởng; Khoan dung; Tích cực tham gia các hoạt động cộng đồng',
      'Khách quan và công bằng; Bảo vệ hòa bình; Quản lí thời gian hiệu quả',
      'Thích ứng với thay đổi; Tiêu dùng thông minh; Vi phạm pháp luật và trách nhiệm pháp lí',
      'Quyền tự do kinh doanh và nghĩa vụ đóng thuế; Quyền và nghĩa vụ của công dân trong hôn nhân và định hướng nghề nghiệp'
    ]
  },

  // ---- GDKT&PL THPT (10..12) ----
  gdktpl: {
    '10': [
      'Nền kinh tế và các chủ thể của nền kinh tế; Thị trường và cơ chế thị trường; Ngân sách nhà nước và thuế',
      'Sản xuất kinh doanh và các mô hình sản xuất kinh doanh; Tín dụng, dịch vụ tín dụng và lập kế hoạch tài chính cá nhân',
      'Hệ thống chính trị nước CHXHCN Việt Nam; Pháp luật nước CHXHCN Việt Nam và thực hiện pháp luật',
      'Hiến pháp nước CHXHCN Việt Nam (chế độ chính trị, quyền con người, quyền và nghĩa vụ cơ bản của công dân, bộ máy nhà nước)'
    ],
    '11': [
      'Cạnh tranh, cung – cầu trong kinh tế thị trường; Lạm phát, thất nghiệp; Thị trường lao động và việc làm',
      'Ý tưởng, cơ hội kinh doanh và năng lực cần thiết của người kinh doanh; Đạo đức kinh doanh và văn hóa tiêu dùng',
      'Quyền bình đẳng của công dân (trước pháp luật, giữa các dân tộc, tôn giáo, bình đẳng giới); Một số quyền dân chủ cơ bản của công dân',
      'Một số quyền tự do cơ bản của công dân (bất khả xâm phạm thân thể, chỗ ở, thư tín, tự do ngôn luận, tín ngưỡng)'
    ],
    '12': [
      'Tăng trưởng và phát triển kinh tế; Hội nhập kinh tế quốc tế; Bảo hiểm và an sinh xã hội',
      'Lập kế hoạch kinh doanh; Trách nhiệm xã hội của doanh nghiệp; Quản lí thu, chi trong gia đình',
      'Một số quyền và nghĩa vụ của công dân về kinh tế, văn hóa, xã hội (kinh doanh, nộp thuế, sở hữu tài sản, hôn nhân, học tập, bảo vệ môi trường)',
      'Một số vấn đề cơ bản của pháp luật quốc tế (công pháp quốc tế, nguyên tắc cơ bản, luật biển quốc tế và bảo vệ chủ quyền quốc gia)'
    ]
  },

  // ---- TIN HỌC (3..12) ----
  tin_hoc: {
    '3': [
      'Thông tin và quyết định; Xử lí thông tin; Máy tính và các bộ phận cơ bản; Làm việc với bàn phím và chuột máy tính',
      'Tổ chức thông tin trong máy tính (tệp và thư mục); Khám phá thông tin trên Internet và giữ an toàn thông tin cá nhân',
      'Sử dụng phần mềm trình chiếu cơ bản (tạo trang chiếu, chèn văn bản, hình ảnh); Luyện gõ bàn phím đúng cách',
      'Giải quyết vấn đề theo từng bước (phân chia công việc thành các việc nhỏ); Thực hiện nhiệm vụ theo hướng dẫn có điều kiện'
    ],
    '4': [
      'Phần cứng, phần mềm máy tính và lợi ích của việc gõ bàn phím đúng cách; Tìm kiếm thông tin trên Internet và bản quyền nội dung số',
      'Tổ chức cây thư mục và sao chép, di chuyển tệp; Tạo bài trình chiếu có hiệu ứng chuyển trang và bố cục hợp lí',
      'Soạn thảo văn bản tiếng Việt cơ bản (định dạng phông chữ, căn lề, chèn hình ảnh và chỉnh sửa văn bản)',
      'Làm quen với môi trường lập trình trực quan Scratch (nhân vật, sân khấu, khối lệnh tuần tự và vòng lặp cơ bản)'
    ],
    '5': [
      'Máy tính có thể giúp em làm những việc gì; Tìm kiếm thông tin trên website và tìm kiếm thông tin trong giải quyết vấn đề',
      'Bản quyền nội dung thông tin và ứng xử văn minh trên mạng; Tổ chức lưu trữ dữ liệu khoa học trong máy tính',
      'Soạn thảo văn bản nâng cao (chèn bảng, định dạng đoạn văn) hoặc thiết kế đồ họa/trình chiếu sáng tạo',
      'Lập trình trực quan Scratch: Biến, biểu thức, cấu trúc rẽ nhánh (nếu... thì...), vòng lặp và tạo chương trình trò chơi/câu chuyện tương tác'
    ],
    '6': [
      'Thông tin và dữ liệu; Biểu diễn thông tin và lưu trữ dữ liệu trong máy tính (bit, byte, KB, MB, GB); Mạng máy tính và Internet',
      'Tổ chức thông tin trên Internet (WWW, trình duyệt, máy tìm kiếm); Thư điện tử (Email) và an toàn thông tin trên Internet',
      'Soạn thảo văn bản (tìm kiếm, thay thế, chèn bảng, định dạng trang, in ấn) và tạo sơ đồ tư duy số',
      'Thuật toán và chương trình máy tính: Mô tả thuật toán bằng liệt kê bước và sơ đồ khối; Các cấu trúc điều khiển cơ bản'
    ],
    '7': [
      'Thiết bị vào – ra của máy tính; Hệ điều hành và phần mềm ứng dụng; Quản lí dữ liệu, tệp tin và sao lưu dữ liệu',
      'Mạng xã hội và một số kênh trao đổi thông tin trên Internet; Văn hóa ứng xử qua phương tiện truyền thông số',
      'Bảng tính điện tử (Excel/Sheets): Địa chỉ ô, công thức, các hàm SUM, AVERAGE, MAX, MIN, COUNT và định dạng bảng tính',
      'Phần mềm trình chiếu nâng cao (hiệu ứng, hình ảnh, cấu trúc phân cấp); Thuật toán tìm kiếm (tuần tự, nhị phân) và sắp xếp cơ bản'
    ],
    '8': [
      'Lịch sử phát triển máy tính; Thông tin trong môi trường số (độ tin cậy, khai thác nguồn thông tin); Đạo đức, pháp luật và văn hóa trong môi trường số',
      'Bảng tính điện tử nâng cao: Địa chỉ tương đối, tuyệt đối, sắp xếp – lọc dữ liệu và trực quan hóa dữ liệu bằng biểu đồ',
      'Soạn thảo văn bản và phần mềm trình chiếu nâng cao (tạo danh sách, mục lục, bản mẫu Slide Master, chèn đa phương tiện)',
      'Lập trình trực quan Scratch nâng cao: Biến, hằng, biểu thức logic, cấu trúc rẽ nhánh, lặp và gỡ lỗi chương trình; Tin học và định hướng nghề nghiệp'
    ],
    '9': [
      'Thế giới kĩ thuật số và ứng dụng CNTT trong giáo dục, kinh tế, y tế; Đánh giá chất lượng thông tin và tác động của công nghệ số đến xã hội',
      'Pháp luật và đạo đức trong sử dụng công nghệ số; Phần mềm mô phỏng và khám phá tri thức; Trình bày thông tin đa phương tiện trong trao đổi',
      'Giải quyết vấn đề bằng bảng tính điện tử (hàm điều kiện IF, COUNTIF, SUMIF, xác thực dữ liệu và quản lí tài chính gia đình)',
      'Bài toán Tin học và quy trình giải quyết vấn đề với máy tính; Làm video số / tạo trang web cơ bản và định hướng nghề nghiệp Tin học'
    ],
    '10': [
      'Thông tin, dữ liệu và xử lí thông tin; Biểu diễn dữ liệu trong máy tính (hệ nhị phân, văn bản, hình ảnh, âm thanh); Thiết bị thông minh và IoT',
      'Mạng máy tính, Internet và Điện toán đám mây; An toàn không gian mạng, phòng chống phần mềm độc hại và bản quyền số',
      'Thiết kế đồ họa với phần mềm vẽ vector / xử lí ảnh cơ bản; Giới thiệu ngôn ngữ lập trình bậc cao Python (biến, kiểu dữ liệu, vào/ra)',
      'Lập trình Python: Cấu trúc rẽ nhánh (if-elif-else), vòng lặp (for, while), kiểu danh sách (list), xâu kí tự (string), hàm (def) và kiểm thử chương trình'
    ],
    '11': [
      'Hệ điều hành, phần mềm nguồn mở và phần mềm chạy trên Internet; Kiến trúc bên trong máy tính và thiết bị số thông minh',
      'Lưu trữ, chia sẻ tệp trên Internet; Tìm kiếm thông tin nâng cao, giao tiếp qua mạng xã hội và phòng tránh lừa đảo trực tuyến',
      'Cơ sở dữ liệu (CSDL) và Hệ quản trị CSDL (DBMS): Mô hình CSDL quan hệ, khóa chính, khóa ngoại, liên kết bảng và bảo mật CSDL',
      'Thực hành tạo và khai thác CSDL quan hệ (SQL / Access / MySQL: tạo bảng, truy vấn SELECT, cập nhật dữ liệu, biểu mẫu và báo cáo)'
    ],
    '12': [
      'Trí tuệ nhân tạo (AI) và ứng dụng trong đời sống; Kết nối mạng máy tính (thiết bị mạng, giao thức TCP/IP, chia sẻ tài nguyên mạng)',
      'Giữ gìn tính nhân văn trong thế giới ảo; Tạo trang web với HTML (cấu trúc văn bản, danh sách, bảng, siêu liên kết, đa phương tiện, biểu mẫu)',
      'Định dạng trang web với CSS (bộ chọn, mô hình hộp, bố cục, màu sắc, phông chữ) và hoàn thiện dự án website giới thiệu',
      'Giới thiệu nhóm nghề dịch vụ và quản trị trong ngành CNTT; Định hướng KHMT/ICT ứng dụng (mô phỏng, khoa học dữ liệu / bảo mật mạng)'
    ]
  },

  // ---- CÔNG NGHỆ (3..12) ----
  cong_nghe: {
    '3': [
      'Tự nhiên và công nghệ; Sử dụng đèn học, quạt điện, máy thu thanh, máy thu hình đúng cách và an toàn',
      'An toàn với môi trường công nghệ trong gia đình; Sử dụng và bảo quản các đồ dùng điện – công nghệ quen thuộc',
      'Thủ công kĩ thuật: Dụng cụ và vật liệu làm đồ dùng học tập; Thực hành làm đồ dùng học tập đơn giản',
      'Thực hành làm biển báo giao thông và đồ chơi đơn giản; Đánh giá sản phẩm thủ công theo tiêu chí an toàn, thẩm mĩ'
    ],
    '4': [
      'Hoa và cây cảnh quanh em: Lợi ích, phân loại một số loại hoa, cây cảnh phổ biến; Vật liệu, dụng cụ và giá thể trồng hoa trong chậu',
      'Kĩ thuật gieo hạt, trồng và chăm sóc hoa, cây cảnh trong chậu; Thực hành trồng cây cảnh trang trí lớp học',
      'Lắp ghép mô hình kĩ thuật: Các chi tiết, dụng cụ bộ lắp ghép; Lắp ghép mô hình cái đu, robot hoặc xe chở hàng',
      'Làm đồ chơi dân gian (chong chóng, đèn lồng); Đánh giá tính thẩm mĩ, độ chắc chắn và an toàn của sản phẩm'
    ],
    '5': [
      'Vai trò của công nghệ và nhà sáng chế; Tìm hiểu thiết kế sản phẩm và các bước thiết kế đơn giản',
      'Sử dụng điện thoại an toàn, tiết kiệm; Sử dụng tủ lạnh đúng cách và tiết kiệm năng lượng điện trong gia đình',
      'Lắp ráp mô hình xe điện chạy bằng pin (nguyên lí hoạt động, lựa chọn chi tiết, lắp ráp và kiểm tra vận hành)',
      'Lắp ráp mô hình máy phát điện gió và mô hình điện mặt trời; Ứng dụng năng lượng tái tạo trong đời sống'
    ],
    '6': [
      'Nhà ở: Khái quát về nhà ở, xây dựng nhà ở, ngôi nhà thông minh và sử dụng năng lượng tiết kiệm, hiệu quả trong gia đình',
      'Bảo quản và chế biến thực phẩm: Giá trị dinh dưỡng, bảo quản an toàn vệ sinh thực phẩm và chế biến thực phẩm không sử dụng nhiệt',
      'Trang phục và thời trang: Các loại vải thường dùng, lựa chọn và bảo quản trang phục phù hợp với lứa tuổi, hoàn cảnh',
      'Đồ dùng điện trong gia đình (bàn là, đèn điện, nồi cơm điện, bếp hồng ngoại): Cấu tạo, nguyên lí và sử dụng an toàn, tiết kiệm'
    ],
    '7': [
      'Trồng trọt: Vai trò, phương thức trồng trọt; Quy trình trồng, chăm sóc, phòng trừ sâu bệnh và thu hoạch cây trồng; Nhân giống vô tính',
      'Lâm nghiệp: Vai trò của rừng, trồng – chăm sóc và bảo vệ tài nguyên rừng bền vững',
      'Chăn nuôi: Vai trò, các phương thức chăn nuôi; Nuôi dưỡng, chăm sóc và phòng trị bệnh cho vật nuôi phổ biến',
      'Thủy sản: Vai trò, các loài thủy sản giá trị kinh tế; Môi trường nuôi, quy trình nuôi dưỡng và bảo vệ nguồn lợi thủy sản'
    ],
    '8': [
      'Vẽ kĩ thuật: Tiêu chuẩn trình bày bản vẽ kĩ thuật; Hình chiếu vuông góc, bản vẽ chi tiết, bản vẽ lắp và bản vẽ nhà',
      'Cơ khí: Vật liệu cơ khí, truyền và biến đổi chuyển động; Dụng cụ và gia công cơ khí cầm tay; Ngành nghề cơ khí',
      'An toàn điện và Kĩ thuật điện: Tai nạn điện, biện pháp an toàn; Mạch điện, mạch điện điều khiển đơn giản và ngành nghề kĩ thuật điện',
      'Thiết kế kĩ thuật: Khái quát, quy trình thiết kế kĩ thuật và thực hành thiết kế sản phẩm đơn giản giải quyết vấn đề thực tiễn'
    ],
    '9': [
      'Định hướng nghề nghiệp: Nghề nghiệp trong lĩnh vực kĩ thuật – công nghệ; Giáo dục kĩ thuật, thị trường lao động và lựa chọn nghề nghiệp',
      'Lắp đặt mạng điện trong nhà (Mạch điện cơ bản): Thiết bị đóng cắt, bảo vệ, dụng cụ đo điện và vật liệu lắp đặt mạng điện',
      'Thiết kế và thực hành lắp đặt mạng điện trong nhà (mạch đèn cầu thang, mạch bảng điện có ổ cắm, cầu chì, công tắc)',
      'Kiểm tra, đánh giá và đảm bảo an toàn mạng điện trong nhà; Hoàn thiện dự án lắp đặt mô hình mạng điện dân dụng'
    ],
    '10': [
      'Đại cương về Công nghệ và Thiết kế kĩ thuật: Bản chất, hệ thống kĩ thuật, công nghệ phổ biến, công nghệ mới và đánh giá công nghệ',
      'Vẽ kĩ thuật cơ sở: Tiêu chuẩn bản vẽ, hình chiếu vuông góc, hình chiếu trục đo, hình biểu diễn vật thể và bản vẽ kĩ thuật',
      'Thiết kế kĩ thuật: Khái quát, các yếu tố ảnh hưởng, nguyên tắc và quy trình thiết kế kĩ thuật; Thiết kế với sự hỗ trợ của máy tính (CAD)',
      'Công nghệ trồng trọt / Dự án thiết kế kĩ thuật: Thực hành thiết kế sản phẩm kĩ thuật hoặc giải pháp công nghệ cao trong sản xuất'
    ],
    '11': [
      'Cơ khí chế tạo / Chăn nuôi: Khái quát cơ khí chế tạo, vật liệu cơ khí, các phương pháp gia công cơ khí và quy trình sản xuất cơ khí',
      'Cơ khí động lực: Khái quát động cơ đốt trong (nguyên lí làm việc động cơ 4 kì, 2 kì), các cơ cấu và hệ thống chính của động cơ',
      'Ô tô và phương tiện giao thông: Hệ thống truyền lực, hệ thống lái, phanh, treo và sử dụng ô tô an toàn, tiết kiệm nhiên liệu',
      'Tự động hóa trong sản xuất cơ khí (Robot công nghiệp, dây chuyền tự động) và bảo vệ môi trường trong sản xuất kĩ thuật'
    ],
    '12': [
      'Kĩ thuật điện: Mạch điện xoay chiều ba pha (cách nối hình sao, tam giác), hệ thống điện quốc gia và mạng điện sản xuất quy mô nhỏ',
      'Hệ thống điện trong gia đình: Sơ đồ, thiết bị điện, tính toán lựa chọn dây dẫn, aptomat và an toàn – tiết kiệm điện năng',
      'Kĩ thuật điện tử: Linh kiện điện tử cơ bản (điện trở, tụ điện, cuộn cảm, diode, transistor, IC) và mạch điện tử tương tự – khuếch đại',
      'Điện tử số và Vi điều khiển: Cổng logic cơ bản, mạch tổ hợp, kiến trúc vi điều khiển (Arduino) và ứng dụng điều khiển tự động'
    ]
  }
};

// ============================================================================
// HÀM TÁCH CỤM CHỦ ĐỀ THÀNH 4 ĐƠN VỊ KIẾN THỨC (HOẶC 3 CHO NGỮ VĂN / TIẾNG VIỆT)
// ============================================================================

function splitToFourUnits(rawTopicSummary: string, subjectName: string, grade: string, semFullName: string): UnitBlueprint[] {
  const parts = rawTopicSummary
    .split(/[;]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const padded: string[] = [...parts];
  while (padded.length < 4) {
    const idx = padded.length;
    if (idx === 1) padded.push(`Các dạng bài tập vận dụng cơ bản (${subjectName} ${grade})`);
    else if (idx === 2) padded.push(`Thực hành, liên hệ thực tiễn (${semFullName})`);
    else padded.push(`Tổng hợp, giải quyết vấn đề nâng cao (${subjectName} ${grade})`);
  }

  const four = padded.slice(0, 4);
  return four.map((item, idx) => {
    const colonIdx = item.indexOf(':');
    const topicLabel = colonIdx > 0 && colonIdx < 42 ? item.slice(0, colonIdx).trim() : `Chủ đề ${idx + 1}. ${item.length > 52 ? item.slice(0, 52) + '…' : item}`;
    const unitLabel = colonIdx > 0 && colonIdx < 42 ? item.slice(colonIdx + 1).trim() : item;
    return {
      topic: topicLabel,
      unit: unitLabel,
      biet: `- Nhận biết, nêu được các khái niệm, quy tắc, đặc điểm cơ bản về ${unitLabel.toLowerCase()}.`,
      hieu: `- Hiểu, giải thích, so sánh và áp dụng trực tiếp kiến thức về ${unitLabel.toLowerCase()} để giải quyết câu hỏi trọng tâm.`,
      vd: `- Vận dụng tổng hợp kiến thức về ${unitLabel.toLowerCase()} để giải quyết bài toán/tình huống thực tiễn gắn với đời sống.`
    };
  });
}

function buildStandard19ColTemplate(
  subjectMeta: SubjectMeta,
  grade: MatrixGrade,
  sem: { code: 'GK1' | 'CK1' | 'GK2' | 'CK2'; label: MatrixSemester; fullName: string },
  rawSummary: string
): ExamMatrixTemplate {
  const level = getSchoolLevelForGrade(grade);
  const units = splitToFourUnits(rawSummary, subjectMeta.name, grade, sem.fullName);
  const idPrefix = `${subjectMeta.id}_${grade}_${sem.code.toLowerCase()}`;
  const duration =
    subjectMeta.id === 'toan'
      ? 90
      : level === 'THCS' && (subjectMeta.id === 'khtn' || subjectMeta.id === 'lich_su_dia_li')
      ? 60
      : 45;

  const matrixRows: MatrixRowItem[] = [
    {
      id: `${idPrefix}-r1`,
      topic: units[0].topic,
      unit: units[0].unit,
      nlc: { biet: 'I.1, I.2, I.3', hieu: 'I.4', vd: '' },
      ds: { biet: 'II.1a, II.1b', hieu: 'II.1c', vd: 'II.1d' },
      tln: { biet: '', hieu: 'III.1', vd: '' },
      tl: { biet: '', hieu: '', vd: '' },
      tong: { biet: 5, hieu: 3, vd: 1 },
      tiLe: '25%'
    },
    {
      id: `${idPrefix}-r2`,
      topic: units[1].topic,
      unit: units[1].unit,
      nlc: { biet: 'I.5, I.6, I.7', hieu: 'I.8', vd: '' },
      ds: { biet: 'II.2a, II.2b', hieu: 'II.2c', vd: 'II.2d' },
      tln: { biet: '', hieu: 'III.2', vd: '' },
      tl: { biet: '', hieu: '', vd: '' },
      tong: { biet: 5, hieu: 3, vd: 1 },
      tiLe: '25%'
    },
    {
      id: `${idPrefix}-r3`,
      topic: units[2].topic,
      unit: units[2].unit,
      nlc: { biet: 'I.9, I.10', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: 'III.3', vd: '' },
      tl: { biet: 'IV.1a (0,5đ)', hieu: '', vd: 'IV.1b (1,0đ)' },
      tong: { biet: 3, hieu: 1, vd: 1 },
      tiLe: '25%'
    },
    {
      id: `${idPrefix}-r4`,
      topic: units[3].topic,
      unit: units[3].unit,
      nlc: { biet: 'I.11, I.12', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: 'III.4' },
      tl: { biet: '', hieu: 'IV.2a (0,5đ)', vd: 'IV.2b (1,0đ)' },
      tong: { biet: 2, hieu: 1, vd: 2 },
      tiLe: '25%'
    }
  ];

  const specUnits: SpecUnitItem[] = [
    {
      id: `${idPrefix}-s1`,
      topic: units[0].topic,
      unit: units[0].unit,
      bietSpec: units[0].biet,
      hieuSpec: units[0].hieu,
      vdSpec: units[0].vd,
      assignedQuestions: { part1: 'I.1, I.2, I.3, I.4', part2: 'II.1a, b, c, d', part3: 'III.1', essay: '' },
      points: 2.5
    },
    {
      id: `${idPrefix}-s2`,
      topic: units[1].topic,
      unit: units[1].unit,
      bietSpec: units[1].biet,
      hieuSpec: units[1].hieu,
      vdSpec: units[1].vd,
      assignedQuestions: { part1: 'I.5, I.6, I.7, I.8', part2: 'II.2a, b, c, d', part3: 'III.2', essay: '' },
      points: 2.5
    },
    {
      id: `${idPrefix}-s3`,
      topic: units[2].topic,
      unit: units[2].unit,
      bietSpec: units[2].biet,
      hieuSpec: units[2].hieu,
      vdSpec: units[2].vd,
      assignedQuestions: { part1: 'I.9, I.10', part2: '', part3: 'III.3', essay: 'IV.1a (0,5đ), IV.1b (1,0đ)' },
      points: 2.5
    },
    {
      id: `${idPrefix}-s4`,
      topic: units[3].topic,
      unit: units[3].unit,
      bietSpec: units[3].biet,
      hieuSpec: units[3].hieu,
      vdSpec: units[3].vd,
      assignedQuestions: { part1: 'I.11, I.12', part2: '', part3: 'III.4', essay: 'IV.2a (0,5đ), IV.2b (1,0đ)' },
      points: 2.5
    }
  ];

  return {
    id: idPrefix,
    subjectId: subjectMeta.id,
    subjectName: subjectMeta.name,
    grade,
    semester: sem.label,
    title: `Đề kiểm tra ${sem.fullName} Môn ${subjectMeta.name} - Lớp ${grade} (Chuẩn GDPT 2018)`,
    badge: `Khung 19 cột CV 7991 • ${level} Lớp ${grade}`,
    description: `Ma trận & bản đặc tả chuẩn GDPT 2018 mới nhất (Thông tư 22/2021 & CV 7991/BGDĐT): ${rawSummary}. Phân bổ 4 dạng thức (12 TN + 2 Đ/S + 4 TLN + 4 ý TL), tỉ lệ 40% Biết – 30% Hiểu – 30% Vận dụng.`,
    durationMinutes: duration,
    totalPoints: 10,
    competencyHeaders: subjectMeta.competencyHeaders,
    qCounts: { mc: 12, tf: 2, sa: 4, essay: 4 },
    matrixRows,
    specUnits,
    topicsList: units.map(u => u.unit)
  };
}

function buildLiteratureTemplate(
  subjectMeta: SubjectMeta,
  grade: MatrixGrade,
  sem: { code: 'GK1' | 'CK1' | 'GK2' | 'CK2'; label: MatrixSemester; fullName: string },
  rawSummary: string
): ExamMatrixTemplate {
  const level = getSchoolLevelForGrade(grade);
  const parts = rawSummary.split(/[;]+/).map(s => s.trim()).filter(Boolean);
  const readingTopic = parts[0] || `Đọc hiểu văn bản ngoài SGK (${subjectMeta.name} ${grade})`;
  const langTopic = parts[1] || `Thực hành tiếng Việt & Viết đoạn văn ngắn`;
  const essayTopic = parts[2] || `Viết bài văn nghị luận chuẩn chương trình GDPT 2018`;
  const idPrefix = `${subjectMeta.id}_${grade}_${sem.code.toLowerCase()}`;

  const matrixRows: MatrixRowItem[] = [
    {
      id: `${idPrefix}-r1`,
      topic: 'Phần I. Đọc hiểu (4,0 điểm)',
      unit: readingTopic,
      nlc: { biet: '', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: 'IV.1 (1,0đ), IV.2 (1,0đ)', hieu: 'IV.3 (1,0đ)', vd: 'IV.4 (1,0đ)' },
      tong: { biet: 2, hieu: 1, vd: 1 },
      tiLe: '40%'
    },
    {
      id: `${idPrefix}-r2`,
      topic: 'Phần II. Viết — Câu 1 (2,0 điểm)',
      unit: `Viết đoạn văn (khoảng 200 chữ) kết hợp ${langTopic}`,
      nlc: { biet: '', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: 'IV.5a (0,5đ)', hieu: 'IV.5b (1,0đ)', vd: 'IV.5c (0,5đ)' },
      tong: { biet: 1, hieu: 1, vd: 1 },
      tiLe: '20%'
    },
    {
      id: `${idPrefix}-r3`,
      topic: 'Phần II. Viết — Câu 2 (4,0 điểm)',
      unit: essayTopic,
      nlc: { biet: '', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: 'IV.6a (1,5đ)', hieu: 'IV.6b (1,0đ)', vd: 'IV.6c (1,5đ)' },
      tong: { biet: 1, hieu: 1, vd: 1 },
      tiLe: '40%'
    }
  ];

  const specUnits: SpecUnitItem[] = [
    {
      id: `${idPrefix}-s1`,
      topic: 'Phần I. Đọc hiểu văn bản ngoài SGK',
      unit: readingTopic,
      bietSpec: '- Nhận biết thể loại, phương thức biểu đạt, ngôi kể, nhân vật trữ tình, chi tiết tiêu biểu và biện pháp tu từ trong văn bản.',
      hieuSpec: '- Phân tích, lí giải ý nghĩa hình ảnh, chi tiết, chủ đề, thông điệp và hiệu quả nghệ thuật của biện pháp tu từ.',
      vdSpec: '- Rút ra bài học nhận thức, bày tỏ quan điểm cá nhân và liên hệ thực tiễn cuộc sống từ nội dung văn bản.',
      assignedQuestions: { part1: '', part2: '', part3: '', essay: 'Câu 1–4 Đọc hiểu (4,0đ)' },
      points: 4.0
    },
    {
      id: `${idPrefix}-s2`,
      topic: 'Phần II. Viết — Đoạn văn',
      unit: langTopic,
      bietSpec: '- Đảm bảo đúng hình thức đoạn văn, xác định đúng vấn đề cần nghị luận/trình bày.',
      hieuSpec: '- Triển khai ý mạch lạc, vận dụng chuẩn xác kiến thức tiếng Việt và lập luận rõ ràng.',
      vdSpec: '- Bàn luận sâu sắc, nêu dẫn chứng phù hợp và liên hệ bản thân thuyết phục.',
      assignedQuestions: { part1: '', part2: '', part3: '', essay: 'Câu 1 Viết (2,0đ)' },
      points: 2.0
    },
    {
      id: `${idPrefix}-s3`,
      topic: 'Phần II. Viết — Bài văn',
      unit: essayTopic,
      bietSpec: '- Đảm bảo cấu trúc 3 phần Mở bài – Thân bài – Kết bài, giới thiệu đúng đối tượng/vấn đề.',
      hieuSpec: '- Xây dựng hệ thống luận điểm rõ ràng, phân tích nội dung và đặc sắc nghệ thuật chặt chẽ.',
      vdSpec: '- Đánh giá khái quát, mở rộng liên hệ sâu sắc, diễn đạt giàu cảm xúc và sáng tạo.',
      assignedQuestions: { part1: '', part2: '', part3: '', essay: 'Câu 2 Viết (4,0đ)' },
      points: 4.0
    }
  ];

  return {
    id: idPrefix,
    subjectId: subjectMeta.id,
    subjectName: subjectMeta.name,
    grade,
    semester: sem.label,
    title: `Đề kiểm tra ${sem.fullName} Môn ${subjectMeta.name} - Lớp ${grade} (Chuẩn CV 3175 & 7991)`,
    badge: `Ngữ văn 100% Tự luận • ${level} Lớp ${grade}`,
    description: `Ma trận & bản đặc tả chuẩn Ngữ văn GDPT 2018 (ngữ liệu ngoài SGK): Đọc hiểu (4,0đ) + Viết (6,0đ). Nội dung trọng tâm: ${rawSummary}. Tỉ lệ 40% Biết – 30% Hiểu – 30% Vận dụng.`,
    durationMinutes: 90,
    totalPoints: 10,
    competencyHeaders: subjectMeta.competencyHeaders,
    qCounts: { mc: 0, tf: 0, sa: 0, essay: 6 },
    matrixRows,
    specUnits,
    topicsList: [readingTopic, langTopic, essayTopic]
  };
}

function buildEnglishSecondaryTemplate(
  subjectMeta: SubjectMeta,
  grade: MatrixGrade,
  sem: { code: 'GK1' | 'CK1' | 'GK2' | 'CK2'; label: MatrixSemester; fullName: string },
  rawSummary: string
): ExamMatrixTemplate {
  const level = getSchoolLevelForGrade(grade);
  const idPrefix = `${subjectMeta.id}_${grade}_${sem.code.toLowerCase()}`;

  const matrixRows: MatrixRowItem[] = [
    {
      id: `${idPrefix}-r1`,
      topic: 'I. Phonetics (Ngữ âm & Trọng âm)',
      unit: `Pronunciation & Word Stress (${sem.fullName} — Lớp ${grade})`,
      nlc: { biet: 'I.1, I.2, I.3, I.4', hieu: 'I.5, I.6', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: '', hieu: '', vd: '' },
      tong: { biet: 4, hieu: 2, vd: 0 },
      tiLe: '15%'
    },
    {
      id: `${idPrefix}-r2`,
      topic: 'II. Vocabulary & Grammar (Từ vựng – Ngữ pháp)',
      unit: rawSummary,
      nlc: { biet: 'I.7, I.8, I.9, I.10, I.11, I.12', hieu: 'I.13, I.14, I.15, I.16', vd: 'I.17, I.18' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: '', hieu: '', vd: '' },
      tong: { biet: 6, hieu: 4, vd: 2 },
      tiLe: '30%'
    },
    {
      id: `${idPrefix}-r3`,
      topic: 'III. Reading Comprehension (Đọc hiểu)',
      unit: `Cloze Test & Reading Passage (${sem.fullName} — Lớp ${grade})`,
      nlc: { biet: 'I.19, I.20, I.21, I.22, I.23, I.24', hieu: 'I.25, I.26, I.27, I.28, I.29, I.30', vd: 'I.31, I.32' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: '', hieu: '', vd: '' },
      tong: { biet: 6, hieu: 6, vd: 2 },
      tiLe: '35%'
    },
    {
      id: `${idPrefix}-r4`,
      topic: 'IV. Writing (Viết & Biến đổi câu)',
      unit: `Sentence transformation, ordering & guided writing (${sem.fullName})`,
      nlc: { biet: '', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: '', hieu: '', vd: 'IV.1 (0,5đ), IV.2 (0,5đ), IV.3 (0,5đ), IV.4 (0,5đ)' },
      tong: { biet: 0, hieu: 0, vd: 4 },
      tiLe: '20%'
    }
  ];

  const specUnits: SpecUnitItem[] = [
    {
      id: `${idPrefix}-s1`,
      topic: 'I. Phonetics',
      unit: `Pronunciation & Stress — Lớp ${grade}`,
      bietSpec: '- Nhận biết cách phát âm nguyên âm, phụ âm và quy tắc trọng âm từ 2–3 âm tiết quen thuộc.',
      hieuSpec: '- Phân biệt âm dễ nhầm và vị trí trọng âm trong các từ vựng thuộc chủ điểm học kì.',
      vdSpec: '- Vận dụng kiến thức ngữ âm vào đọc hiểu và giao tiếp chuẩn xác.',
      assignedQuestions: { part1: 'I.1 – I.6', part2: '', part3: '', essay: '' },
      points: 1.5
    },
    {
      id: `${idPrefix}-s2`,
      topic: 'II. Vocabulary & Grammar',
      unit: rawSummary,
      bietSpec: '- Nhận biết từ vựng, cụm từ cố định, thì động từ và cấu trúc ngữ pháp cơ bản.',
      hieuSpec: '- Hiểu ngữ cảnh giao tiếp để chọn dạng từ, liên từ và cấu trúc câu phù hợp.',
      vdSpec: '- Vận dụng linh hoạt ngữ pháp và từ vựng học thuật vào tình huống thực tế.',
      assignedQuestions: { part1: 'I.7 – I.18', part2: '', part3: '', essay: '' },
      points: 3.0
    },
    {
      id: `${idPrefix}-s3`,
      topic: 'III. Reading Comprehension',
      unit: `Cloze Test & Reading Passage (${sem.fullName})`,
      bietSpec: '- Tìm thông tin chi tiết, nhận diện từ loại và từ nối đơn giản trong đoạn văn.',
      hieuSpec: '- Hiểu ý chính, suy luận nghĩa từ theo ngữ cảnh và xác định từ quy chiếu.',
      vdSpec: '- Tổng hợp thông tin, suy luận quan điểm tác giả và rút ra tiêu đề phù hợp.',
      assignedQuestions: { part1: 'I.19 – I.32', part2: '', part3: '', essay: '' },
      points: 3.5
    },
    {
      id: `${idPrefix}-s4`,
      topic: 'IV. Writing',
      unit: `Sentence transformation & Guided writing`,
      bietSpec: '- Đảm bảo chính tả và trật tự từ cơ bản trong câu tiếng Anh.',
      hieuSpec: '- Kết nối câu đúng ngữ pháp, chuyển đổi cấu trúc đồng nghĩa chính xác.',
      vdSpec: '- Viết lại câu hoàn chỉnh và viết đoạn ngắn mạch lạc theo chủ điểm Lớp ' + grade + '.',
      assignedQuestions: { part1: '', part2: '', part3: '', essay: 'IV.1 – IV.4 (2,0đ)' },
      points: 2.0
    }
  ];

  return {
    id: idPrefix,
    subjectId: subjectMeta.id,
    subjectName: subjectMeta.name,
    grade,
    semester: sem.label,
    title: `Đề kiểm tra ${sem.fullName} Môn Tiếng Anh - Lớp ${grade} (Chuẩn GDPT 2018)`,
    badge: `Tiếng Anh 32 TN + 4 Viết • ${level} Lớp ${grade}`,
    description: `Ma trận & bản đặc tả Tiếng Anh Lớp ${grade} (${sem.fullName}): ${rawSummary}. Chuẩn 40% Biết – 30% Hiểu – 30% Vận dụng (60 phút, 10,0 điểm).`,
    durationMinutes: 60,
    totalPoints: 10,
    competencyHeaders: subjectMeta.competencyHeaders,
    qCounts: { mc: 32, tf: 0, sa: 0, essay: 4 },
    matrixRows,
    specUnits,
    topicsList: [
      'Phonetics (Pronunciation & Stress)',
      rawSummary,
      'Reading Comprehension (Cloze & Passage)',
      'Writing (Transformation & Guided Writing)'
    ]
  };
}

function buildPrimaryTT27Template(
  subjectMeta: SubjectMeta,
  grade: MatrixGrade,
  sem: { code: 'GK1' | 'CK1' | 'GK2' | 'CK2'; label: MatrixSemester; fullName: string },
  rawSummary: string
): ExamMatrixTemplate {
  const idPrefix = `${subjectMeta.id}_${grade}_${sem.code.toLowerCase()}`;

  // Tiếng Việt Tiểu học: Đọc hiểu 5.0đ + Chính tả 2.0đ + Tập làm văn 3.0đ (Chuẩn TT 27/2020)
  if (subjectMeta.id === 'tieng_viet') {
    const parts = rawSummary.split(/[;]+/).map(s => s.trim()).filter(Boolean);
    const readPart = parts[0] || `Đọc hiểu văn bản phù hợp lớp ${grade}`;
    const langPart = parts[1] || `Chính tả & Luyện từ và câu lớp ${grade}`;
    const writePart = parts[2] || `Tập làm văn / Viết đoạn văn lớp ${grade}`;

    const matrixRows: MatrixRowItem[] = [
      {
        id: `${idPrefix}-r1`,
        topic: 'Phần I. Đọc hiểu & Kiến thức tiếng Việt (5,0đ)',
        unit: readPart,
        nlc: { biet: 'I.1, I.2, I.3, I.4, I.5, I.6', hieu: 'I.7, I.8, I.9, I.10', vd: '' },
        ds: { biet: '', hieu: '', vd: '' },
        tln: { biet: '', hieu: '', vd: '' },
        tl: { biet: 'IV.1 (1,0đ)', hieu: 'IV.2 (1,0đ)', vd: 'IV.3 (0,5đ)' },
        tong: { biet: 7, hieu: 5, vd: 1 },
        tiLe: '50%'
      },
      {
        id: `${idPrefix}-r2`,
        topic: 'Phần II. Kiểm tra Viết — Chính tả (2,0đ)',
        unit: langPart,
        nlc: { biet: '', hieu: '', vd: '' },
        ds: { biet: '', hieu: '', vd: '' },
        tln: { biet: '', hieu: '', vd: '' },
        tl: { biet: 'IV.4a (1,0đ)', hieu: 'IV.4b (1,0đ)', vd: '' },
        tong: { biet: 1, hieu: 1, vd: 0 },
        tiLe: '20%'
      },
      {
        id: `${idPrefix}-r3`,
        topic: 'Phần II. Kiểm tra Viết — Tập làm văn (3,0đ)',
        unit: writePart,
        nlc: { biet: '', hieu: '', vd: '' },
        ds: { biet: '', hieu: '', vd: '' },
        tln: { biet: '', hieu: '', vd: '' },
        tl: { biet: 'IV.5a (0,5đ)', hieu: 'IV.5b (1,0đ)', vd: 'IV.5c (1,5đ)' },
        tong: { biet: 1, hieu: 1, vd: 1 },
        tiLe: '30%'
      }
    ];

    const specUnits: SpecUnitItem[] = [
      {
        id: `${idPrefix}-s1`,
        topic: 'Đọc hiểu & Kiến thức tiếng Việt',
        unit: readPart,
        bietSpec: '- Mức 1 (Nhận biết): Đọc đúng văn bản, nhận biết chi tiết trực tiếp, từ ngữ và dấu câu cơ bản.',
        hieuSpec: '- Mức 2 (Kết nối): Hiểu nội dung chính, ý nghĩa chi tiết và vận dụng kiến thức luyện từ và câu.',
        vdSpec: '- Mức 3 (Vận dụng): Nêu cảm nghĩ, bài học hoặc đặt câu sáng tạo gắn với đời sống.',
        assignedQuestions: { part1: 'I.1 – I.10 (2,5đ)', part2: '', part3: '', essay: 'IV.1 – IV.3 (2,5đ)' },
        points: 5.0
      },
      {
        id: `${idPrefix}-s2`,
        topic: 'Chính tả (Nghe – viết / Nhìn – viết)',
        unit: langPart,
        bietSpec: '- Mức 1: Viết đúng cỡ chữ, đúng dòng, trình bày sạch đẹp đoạn văn/bài thơ theo yêu cầu.',
        hieuSpec: '- Mức 2: Viết đúng quy tắc chính tả âm đầu, vần, thanh điệu và chữ viết hoa.',
        vdSpec: '- Mức 3: Tự rà soát, phát hiện và sửa lỗi chính tả cẩn thận.',
        assignedQuestions: { part1: '', part2: '', part3: '', essay: 'IV.4a, IV.4b (2,0đ)' },
        points: 2.0
      },
      {
        id: `${idPrefix}-s3`,
        topic: 'Tập làm văn / Viết đoạn văn, bài văn',
        unit: writePart,
        bietSpec: '- Mức 1: Xác định đúng đề tài, viết đúng cấu trúc câu và đảm bảo độ dài yêu cầu.',
        hieuSpec: '- Mức 2: Sắp xếp ý hợp lí, dùng từ gợi tả, diễn đạt mạch lạc rõ ràng.',
        vdSpec: '- Mức 3: Thể hiện cảm xúc chân thật, hình ảnh sinh động, có nét sáng tạo riêng.',
        assignedQuestions: { part1: '', part2: '', part3: '', essay: 'IV.5a, b, c (3,0đ)' },
        points: 3.0
      }
    ];

    return {
      id: idPrefix,
      subjectId: subjectMeta.id,
      subjectName: subjectMeta.name,
      grade,
      semester: sem.label,
      title: `Đề kiểm tra ${sem.fullName} Môn Tiếng Việt - Lớp ${grade} (Chuẩn TT 27/2020)`,
      badge: `Tiểu học TT 27 • 3 Mức độ • Lớp ${grade}`,
      description: `Ma trận & bản đặc tả Tiếng Việt Lớp ${grade} theo Thông tư 27/2020/TT-BGDĐT (Mức 1: 40% – Mức 2: 40% – Mức 3: 20%): ${rawSummary}.`,
      durationMinutes: 40,
      totalPoints: 10,
      competencyHeaders: subjectMeta.competencyHeaders,
      qCounts: { mc: 10, tf: 0, sa: 0, essay: 7 },
      matrixRows,
      specUnits,
      topicsList: [readPart, langPart, writePart]
    };
  }

  // Các môn Tiểu học còn lại (Toán, Tiếng Anh, TN&XH, Khoa học, Lịch sử & Địa lí, Tin học, Công nghệ, Đạo đức)
  const units = splitToFourUnits(rawSummary, subjectMeta.name, grade, sem.fullName);

  const matrixRows: MatrixRowItem[] = [
    {
      id: `${idPrefix}-r1`,
      topic: units[0].topic,
      unit: units[0].unit,
      nlc: { biet: 'I.1, I.2, I.3, I.4', hieu: 'I.5, I.6', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: '', hieu: 'IV.1 (1,0đ)', vd: '' },
      tong: { biet: 4, hieu: 3, vd: 0 },
      tiLe: '25%'
    },
    {
      id: `${idPrefix}-r2`,
      topic: units[1].topic,
      unit: units[1].unit,
      nlc: { biet: 'I.7, I.8, I.9, I.10', hieu: 'I.11, I.12', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: '', hieu: 'IV.2 (1,0đ)', vd: '' },
      tong: { biet: 4, hieu: 3, vd: 0 },
      tiLe: '25%'
    },
    {
      id: `${idPrefix}-r3`,
      topic: units[2].topic,
      unit: units[2].unit,
      nlc: { biet: 'I.13, I.14', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: 'IV.3a (1,0đ)', hieu: 'IV.3b (1,0đ)', vd: '' },
      tong: { biet: 3, hieu: 1, vd: 0 },
      tiLe: '25%'
    },
    {
      id: `${idPrefix}-r4`,
      topic: units[3].topic,
      unit: units[3].unit,
      nlc: { biet: 'I.15, I.16', hieu: '', vd: '' },
      ds: { biet: '', hieu: '', vd: '' },
      tln: { biet: '', hieu: '', vd: '' },
      tl: { biet: '', hieu: '', vd: 'IV.4a (1,0đ), IV.4b (1,0đ)' },
      tong: { biet: 2, hieu: 0, vd: 2 },
      tiLe: '25%'
    }
  ];

  const specUnits: SpecUnitItem[] = [
    {
      id: `${idPrefix}-s1`,
      topic: units[0].topic,
      unit: units[0].unit,
      bietSpec: `- Mức 1 (Nhận biết): ${units[0].biet.replace(/^- /, '')}`,
      hieuSpec: `- Mức 2 (Kết nối): ${units[0].hieu.replace(/^- /, '')}`,
      vdSpec: `- Mức 3 (Vận dụng): ${units[0].vd.replace(/^- /, '')}`,
      assignedQuestions: { part1: 'I.1 – I.6', part2: '', part3: '', essay: 'IV.1 (1,0đ)' },
      points: 2.5
    },
    {
      id: `${idPrefix}-s2`,
      topic: units[1].topic,
      unit: units[1].unit,
      bietSpec: `- Mức 1 (Nhận biết): ${units[1].biet.replace(/^- /, '')}`,
      hieuSpec: `- Mức 2 (Kết nối): ${units[1].hieu.replace(/^- /, '')}`,
      vdSpec: `- Mức 3 (Vận dụng): ${units[1].vd.replace(/^- /, '')}`,
      assignedQuestions: { part1: 'I.7 – I.12', part2: '', part3: '', essay: 'IV.2 (1,0đ)' },
      points: 2.5
    },
    {
      id: `${idPrefix}-s3`,
      topic: units[2].topic,
      unit: units[2].unit,
      bietSpec: `- Mức 1 (Nhận biết): ${units[2].biet.replace(/^- /, '')}`,
      hieuSpec: `- Mức 2 (Kết nối): ${units[2].hieu.replace(/^- /, '')}`,
      vdSpec: `- Mức 3 (Vận dụng): ${units[2].vd.replace(/^- /, '')}`,
      assignedQuestions: { part1: 'I.13, I.14', part2: '', part3: '', essay: 'IV.3a (1,0đ), IV.3b (1,0đ)' },
      points: 2.5
    },
    {
      id: `${idPrefix}-s4`,
      topic: units[3].topic,
      unit: units[3].unit,
      bietSpec: `- Mức 1 (Nhận biết): ${units[3].biet.replace(/^- /, '')}`,
      hieuSpec: `- Mức 2 (Kết nối): ${units[3].hieu.replace(/^- /, '')}`,
      vdSpec: `- Mức 3 (Vận dụng): ${units[3].vd.replace(/^- /, '')}`,
      assignedQuestions: { part1: 'I.15, I.16', part2: '', part3: '', essay: 'IV.4a (1,0đ), IV.4b (1,0đ)' },
      points: 2.5
    }
  ];

  return {
    id: idPrefix,
    subjectId: subjectMeta.id,
    subjectName: subjectMeta.name,
    grade,
    semester: sem.label,
    title: `Đề kiểm tra ${sem.fullName} Môn ${subjectMeta.name} - Lớp ${grade} (Chuẩn TT 27/2020)`,
    badge: `Tiểu học TT 27 • 3 Mức độ • Lớp ${grade}`,
    description: `Ma trận & bản đặc tả chuẩn Tiểu học theo Thông tư 27/2020/TT-BGDĐT (Mức 1: 40% – Mức 2: 40% – Mức 3: 20%): ${rawSummary}. Gồm 16 câu TNKQ (4,0đ) + 6 bài Tự luận (6,0đ).`,
    durationMinutes: 40,
    totalPoints: 10,
    competencyHeaders: subjectMeta.competencyHeaders,
    qCounts: { mc: 16, tf: 0, sa: 0, essay: 6 },
    matrixRows,
    specUnits,
    topicsList: units.map(u => u.unit)
  };
}

// ============================================================================
// HÀM SINH TOÀN BỘ MẪU MA TRẬN CÒN THIẾU CHO LỚP 1 -> 12 × ĐỦ MÔN × 4 KÌ
// ============================================================================

export function buildAllGradesMissingMatrixTemplates(
  existingTemplates: ExamMatrixTemplate[]
): ExamMatrixTemplate[] {
  const existingKeys = new Set(
    existingTemplates.map(t => `${t.subjectId}::${t.grade}::${t.semester}`)
  );

  const generated: ExamMatrixTemplate[] = [];
  const allGrades: MatrixGrade[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  for (const grade of allGrades) {
    const level = getSchoolLevelForGrade(grade);
    const gradeSubjects = MATRIX_SUBJECT_CATALOG.filter(s => s.grades.includes(grade));

    for (const subj of gradeSubjects) {
      const semSummaries = CURRICULUM_TOPICS[subj.id]?.[grade];
      if (!semSummaries) continue;

      SEMESTERS.forEach((sem, semIdx) => {
        const key = `${subj.id}::${grade}::${sem.label}`;
        if (existingKeys.has(key)) return; // Giữ nguyên 100% các mẫu thủ công đã có

        const rawSummary = semSummaries[semIdx] || `Nội dung trọng tâm ${sem.fullName} môn ${subj.name} lớp ${grade}`;

        let tpl: ExamMatrixTemplate;
        if (level === 'Tiểu học') {
          tpl = buildPrimaryTT27Template(subj, grade, sem, rawSummary);
        } else if (subj.id === 'ngu_van') {
          tpl = buildLiteratureTemplate(subj, grade, sem, rawSummary);
        } else if (subj.id === 'tieng_anh') {
          tpl = buildEnglishSecondaryTemplate(subj, grade, sem, rawSummary);
        } else {
          tpl = buildStandard19ColTemplate(subj, grade, sem, rawSummary);
        }

        generated.push(tpl);
      });
    }
  }

  return generated;
}
