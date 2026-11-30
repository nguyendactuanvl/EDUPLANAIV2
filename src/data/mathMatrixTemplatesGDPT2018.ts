import type { ExamMatrixTemplate, MatrixRowItem, SpecUnitItem } from './matrixLibraryData';

interface RawMathUnitInput {
  id: string;
  topic: string;
  unit: string;
  nlc?: { biet?: string; hieu?: string; vd?: string };
  ds?: { biet?: string; hieu?: string; vd?: string };
  tln?: { biet?: string; hieu?: string; vd?: string };
  tl?: { biet?: string; hieu?: string; vd?: string };
  bietSpec: string;
  hieuSpec: string;
  vdSpec: string;
}

function splitTokens(codeStr?: string): string[] {
  if (!codeStr || !codeStr.trim()) return [];
  const tokens: string[] = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < codeStr.length; i++) {
    const ch = codeStr[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if ((ch === ',' || ch === ';' || ch === '\n') && depth === 0) {
      if (current.trim()) tokens.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) tokens.push(current.trim());
  return tokens;
}

function countCommands(codeStr?: string): number {
  const parts = splitTokens(codeStr);
  let count = 0;
  for (const p of parts) {
    if (/II\.\d+[a-d]{4}/i.test(p)) count += 4;
    else if (/II\.\d+[a-d]{2}/i.test(p)) count += 2;
    else count += 1;
  }
  return count;
}

function countScore(codeStr?: string): number {
  const parts = splitTokens(codeStr);
  let score = 0;
  for (const p of parts) {
    const explicit = p.match(/\((\d+(?:[.,]\d+)?)\s*đ\)/i);
    if (explicit) {
      const val = parseFloat(explicit[1].replace(',', '.'));
      if (!Number.isNaN(val)) {
        score += val;
        continue;
      }
    }
    if (/^I\.\d+/i.test(p)) score += 0.25;
    else if (/^II\.\d+[a-d]{2}/i.test(p)) score += 0.5;
    else if (/^II\.\d+[a-d]/i.test(p)) score += 0.25;
    else if (/^III\.\d+/i.test(p)) score += 0.5;
    else if (/^(?:TL|IV\.)\d+/i.test(p)) score += 1.0;
    else score += 0.25;
  }
  return score;
}

function joinCodes(...parts: (string | undefined)[]): string {
  return parts.map(p => (p || '').trim()).filter(Boolean).join(', ');
}

function formatPercent(score: number): string {
  const pct = Math.round(score * 1000) / 100; // score/10 * 100 = score * 10
  return `${String(pct).replace('.', ',')}%`;
}

function buildMathTemplate(config: {
  id: string;
  grade: '10' | '11' | '12';
  semester: 'Giữa kì I' | 'Cuối kì I' | 'Giữa kì II' | 'Cuối kì II';
  title: string;
  badge: string;
  description: string;
  units: RawMathUnitInput[];
}): ExamMatrixTemplate {
  const matrixRows: MatrixRowItem[] = [];
  const specUnits: SpecUnitItem[] = [];
  const topicSet: string[] = [];

  for (const u of config.units) {
    if (!topicSet.includes(u.topic)) topicSet.push(u.topic);

    const nlc = { biet: u.nlc?.biet || '', hieu: u.nlc?.hieu || '', vd: u.nlc?.vd || '' };
    const ds = { biet: u.ds?.biet || '', hieu: u.ds?.hieu || '', vd: u.ds?.vd || '' };
    const tln = { biet: u.tln?.biet || '', hieu: u.tln?.hieu || '', vd: u.tln?.vd || '' };
    const tl = { biet: u.tl?.biet || '', hieu: u.tl?.hieu || '', vd: u.tl?.vd || '' };

    const bietCount = countCommands(nlc.biet) + countCommands(ds.biet) + countCommands(tln.biet) + countCommands(tl.biet);
    const hieuCount = countCommands(nlc.hieu) + countCommands(ds.hieu) + countCommands(tln.hieu) + countCommands(tl.hieu);
    const vdCount = countCommands(nlc.vd) + countCommands(ds.vd) + countCommands(tln.vd) + countCommands(tl.vd);

    const rowScore = Math.round(
      (
        countScore(nlc.biet) + countScore(nlc.hieu) + countScore(nlc.vd) +
        countScore(ds.biet) + countScore(ds.hieu) + countScore(ds.vd) +
        countScore(tln.biet) + countScore(tln.hieu) + countScore(tln.vd) +
        countScore(tl.biet) + countScore(tl.hieu) + countScore(tl.vd)
      ) * 100
    ) / 100;

    matrixRows.push({
      id: `${config.id}-row-${u.id}`,
      topic: u.topic,
      unit: u.unit,
      nlc,
      ds,
      tln,
      tl,
      tong: { biet: bietCount, hieu: hieuCount, vd: vdCount },
      tiLe: formatPercent(rowScore)
    });

    specUnits.push({
      id: `${config.id}-spec-${u.id}`,
      topic: u.topic,
      unit: u.unit,
      bietSpec: u.bietSpec,
      hieuSpec: u.hieuSpec,
      vdSpec: u.vdSpec,
      assignedQuestions: {
        part1: joinCodes(nlc.biet, nlc.hieu, nlc.vd),
        part2: joinCodes(ds.biet, ds.hieu, ds.vd),
        part3: joinCodes(tln.biet, tln.hieu, tln.vd),
        essay: joinCodes(tl.biet, tl.hieu, tl.vd)
      },
      points: rowScore
    });
  }

  return {
    id: config.id,
    subjectId: 'toan',
    subjectName: 'Toán học',
    grade: config.grade,
    semester: config.semester,
    title: config.title,
    badge: config.badge,
    description: config.description,
    durationMinutes: 90,
    totalPoints: 10,
    competencyHeaders: {
      c1: 'Biết',
      c2: 'Hiểu',
      c3: 'Vận dụng'
    },
    qCounts: { mc: 12, tf: 2, sa: 4, essay: 3 },
    matrixRows,
    specUnits,
    topicsList: topicSet
  };
}

// ============================================================================
// A. KHỐI 10 (3 MẪU MỚI: CK1, GK2, CK2 — GIỮ NGUYÊN GK1 ĐÃ CÓ)
// ============================================================================

export const TEMPLATE_TOAN_10_CK1: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_10_ck1',
  grade: '10',
  semester: 'Cuối kì I',
  title: 'Đề kiểm tra Cuối học kì I Môn Toán - Khối 10 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 10 CK1 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Mệnh đề và tập hợp, BPT bậc nhất hai ẩn, Hệ thức lượng trong tam giác, Vectơ, Mẫu số liệu không ghép nhóm. 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương I. Mệnh đề và tập hợp',
      unit: 'Mệnh đề, tập hợp và các phép toán trên tập hợp',
      nlc: { biet: 'I.1, I.2' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết mệnh đề, mệnh đề phủ định, mệnh đề chứa biến, mệnh đề kéo theo và mệnh đề tương đương.\n- Nhận biết cách xác định tập hợp, tập hợp con và các phép toán giao, hợp, hiệu, phần bù trên tập số thực.',
      hieuSpec: '- Xác định được tính đúng sai của mệnh đề toán học và thực hiện thành thạo các phép toán trên khoảng, đoạn.',
      vdSpec: '- Vận dụng biểu đồ Ven và các phép toán tập hợp để giải bài toán đếm thực tế.'
    },
    {
      id: '2',
      topic: 'Chương II. Bất phương trình và hệ BPT bậc nhất hai ẩn',
      unit: 'BPT và hệ BPT bậc nhất hai ẩn',
      nlc: { biet: 'I.3', hieu: 'I.4' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết bất phương trình và hệ bất phương trình bậc nhất hai ẩn, kiểm tra cặp số $(x_0; y_0)$ có là nghiệm hay không.',
      hieuSpec: '- Biểu diễn được miền nghiệm của bất phương trình và hệ bất phương trình bậc nhất hai ẩn trên mặt phẳng tọa độ $Oxy$.',
      vdSpec: '- Vận dụng miền nghiệm của hệ BPT bậc nhất hai ẩn để giải bài toán tối ưu lợi nhuận, chi phí trong thực tiễn.'
    },
    {
      id: '3',
      topic: 'Chương III. Hệ thức lượng trong tam giác',
      unit: 'Giá trị lượng giác của góc từ $0^\\circ$ đến $180^\\circ$, định lí côsin và định lí sin',
      nlc: { biet: 'I.5, I.6' },
      ds: { biet: 'II.1a, II.1b', hieu: 'II.1c, II.1d' },
      tln: { hieu: 'III.2' },
      bietSpec: '- Nhận biết giá trị lượng giác của các góc đặc biệt từ $0^\\circ$ đến $180^\\circ$ và mối liên hệ hai góc bù nhau, phụ nhau.\n- Nhận biết công thức định lí côsin, định lí sin và các công thức tính diện tích tam giác.',
      hieuSpec: '- Tính được độ dài cạnh, số đo góc, bán kính đường tròn nội tiếp, ngoại tiếp và diện tích tam giác khi biết các yếu tố cho trước.',
      vdSpec: '- Vận dụng định lí sin, côsin giải các bài toán đo đạc khoảng cách, chiều cao trong thực tế.'
    },
    {
      id: '4',
      topic: 'Chương IV. Vectơ',
      unit: 'Các khái niệm mở đầu, tổng hiệu vectơ, tích vectơ với một số, vectơ trong mặt phẳng tọa độ, tích vô hướng',
      nlc: { biet: 'I.7, I.8', hieu: 'I.9' },
      ds: { biet: 'II.2a, II.2b', hieu: 'II.2c, II.2d' },
      tln: { hieu: 'III.3' },
      tl: { vd: 'IV.3a (0,5đ), IV.3b (1đ)' },
      bietSpec: '- Nhận biết khái niệm vectơ, độ dài vectơ, hai vectơ cùng phương, cùng hướng, bằng nhau.\n- Nhận biết tọa độ của điểm, tọa độ của vectơ và biểu thức tọa độ của tích vô hướng $\\vec{u} \\cdot \\vec{v}$.',
      hieuSpec: '- Thực hiện các phép toán cộng, trừ vectơ, nhân vectơ với một số theo quy tắc hình học và tọa độ.\n- Tính được góc giữa hai vectơ và xét điều kiện vuông góc, cùng phương.',
      vdSpec: '- Vận dụng phương pháp vectơ và tích vô hướng để chứng minh tính chất hình học, tìm điểm thỏa mãn đẳng thức vectơ hoặc giải bài toán tổng hợp lực trong vật lí.'
    },
    {
      id: '5',
      topic: 'Chương V. Các số đặc trưng của mẫu số liệu không ghép nhóm',
      unit: 'Số gần đúng, các số đặc trưng đo xu thế trung tâm và đo độ phân tán',
      nlc: { biet: 'I.10, I.11', hieu: 'I.12' },
      tln: { biet: 'III.4' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết số gần đúng, sai số tuyệt đối, quy tắc làm tròn số.\n- Nhận biết số trung bình $\\bar{x}$, trung vị $M_e$, mốt $M_o$, khoảng biến thiên $R$ và khoảng tứ phân vị $\\Delta_Q$.',
      hieuSpec: '- Tính được các tứ phân vị $Q_1, Q_2, Q_3$, phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu không ghép nhóm.',
      vdSpec: '- Sử dụng các số đặc trưng đo độ phân tán để phát hiện giá trị bất thường và so sánh mức độ ổn định của hai mẫu số liệu thực tế.'
    }
  ]
});

export const TEMPLATE_TOAN_10_GK2: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_10_gk2',
  grade: '10',
  semester: 'Giữa kì II',
  title: 'Đề kiểm tra Giữa học kì II Môn Toán - Khối 10 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 10 GK2 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Chương VI Hàm số, đồ thị và ứng dụng; Chương VII Phương pháp tọa độ trong mặt phẳng (Đường thẳng, góc và khoảng cách). 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương VI. Hàm số, đồ thị và ứng dụng',
      unit: 'Hàm số và đồ thị',
      nlc: { biet: 'I.1, I.2' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết khái niệm hàm số, tập xác định, tập giá trị của hàm số cho bằng công thức hoặc đồ thị.\n- Nhận biết khoảng đồng biến, nghịch biến của hàm số từ đồ thị.',
      hieuSpec: '- Tìm được tập xác định của các hàm số chứa phân thức và căn thức bậc hai đơn giản; đọc và phân tích sự biến thiên từ đồ thị.',
      vdSpec: '- Thiết lập được hàm số mô tả mối liên hệ giữa hai đại lượng trong các tình huống thực tế (tính cước điện, nước, cước vận tải).'
    },
    {
      id: '2',
      topic: 'Chương VI. Hàm số, đồ thị và ứng dụng',
      unit: 'Hàm số bậc hai',
      nlc: { biet: 'I.3, I.4', hieu: 'I.5' },
      ds: { biet: 'II.1a, II.1b', hieu: 'II.1c, II.1d' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết dạng hàm số bậc hai $y = ax^2 + bx + c$ ($a \\ne 0$), tọa độ đỉnh $I\\left(-\\frac{b}{2a}; -\\frac{\\Delta}{4a}\\right)$ và trục đối xứng $x = -\\frac{b}{2a}$.',
      hieuSpec: '- Lập bảng biến thiên, vẽ đồ thị parabol và xác định công thức hàm số bậc hai khi biết các yếu tố (đỉnh, trục đối xứng, điểm đi qua).',
      vdSpec: '- Vận dụng hàm số bậc hai giải quyết các bài toán thực tiễn về quỹ đạo parabol, cổng vòm, bài toán tối ưu doanh thu và diện tích.'
    },
    {
      id: '3',
      topic: 'Chương VI. Hàm số, đồ thị và ứng dụng',
      unit: 'Dấu của tam thức bậc hai',
      nlc: { biet: 'I.6', hieu: 'I.7' },
      tln: { hieu: 'III.2' },
      bietSpec: '- Nhận biết tam thức bậc hai $f(x) = ax^2 + bx + c$ ($a \\ne 0$) và định lí về dấu của tam thức bậc hai theo biệt thức $\\Delta$.',
      hieuSpec: '- Giải được bất phương trình bậc hai một ẩn và xét dấu biểu thức bậc hai.',
      vdSpec: '- Tìm điều kiện tham số $m$ để tam thức bậc hai luôn dương hoặc luôn âm với mọi $x \\in \\mathbb{R}$.'
    },
    {
      id: '4',
      topic: 'Chương VI. Hàm số, đồ thị và ứng dụng',
      unit: 'Phương trình quy về phương trình bậc hai',
      nlc: { biet: 'I.8' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết hai dạng phương trình chứa căn quy về bậc hai: $\\sqrt{ax^2 + bx + c} = \\sqrt{dx^2 + ex + f}$ và $\\sqrt{ax^2 + bx + c} = dx + e$.',
      hieuSpec: '- Giải thành thạo phương trình chứa căn thức bậc hai bằng phép bình phương hai vế và kiểm tra điều kiện nghiệm ngoại lai.',
      vdSpec: '- Vận dụng giải phương trình quy về bậc hai vào bài toán hình học và thực tiễn.'
    },
    {
      id: '5',
      topic: 'Chương VII. Phương pháp tọa độ trong mặt phẳng',
      unit: 'Phương trình đường thẳng',
      nlc: { biet: 'I.9, I.10', hieu: 'I.11' },
      ds: { biet: 'II.2a, II.2b', hieu: 'II.2c, II.2d' },
      tln: { biet: 'III.3' },
      bietSpec: '- Nhận biết vectơ pháp tuyến $\\vec{n}$, vectơ chỉ phương $\\vec{u}$, phương trình tổng quát $ax + by + c = 0$ và phương trình tham số của đường thẳng.',
      hieuSpec: '- Viết được phương trình tổng quát, phương trình tham số của đường thẳng đi qua hai điểm, hoặc đi qua một điểm và song song/vuông góc với đường thẳng cho trước.',
      vdSpec: '- Chuyển đổi linh hoạt giữa phương trình tham số và phương trình tổng quát để xác định tọa độ giao điểm, hình chiếu vuông góc.'
    },
    {
      id: '6',
      topic: 'Chương VII. Phương pháp tọa độ trong mặt phẳng',
      unit: 'Vị trí tương đối giữa hai đường thẳng, góc và khoảng cách',
      nlc: { biet: 'I.12' },
      tln: { hieu: 'III.4' },
      tl: { vd: 'IV.3a (0,5đ), IV.3b (1đ)' },
      bietSpec: '- Nhận biết điều kiện hai đường thẳng cắt nhau, song song, trùng nhau, vuông góc; công thức tính góc và khoảng cách từ điểm đến đường thẳng.',
      hieuSpec: '- Tính được góc giữa hai đường thẳng và khoảng cách từ một điểm $M(x_0; y_0)$ đến đường thẳng $\\Delta: ax + by + c = 0$.',
      vdSpec: '- Vận dụng tọa độ đường thẳng, góc và khoảng cách để giải bài toán hình học tam giác, tìm tọa độ điểm thỏa mãn điều kiện cho trước và bài toán thực tiễn.'
    }
  ]
});

export const TEMPLATE_TOAN_10_CK2: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_10_ck2',
  grade: '10',
  semester: 'Cuối kì II',
  title: 'Đề kiểm tra Cuối học kì II Môn Toán - Khối 10 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 10 CK2 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Hàm số bậc hai & tam thức, Tọa độ mặt phẳng (đường thẳng, đường tròn, ba đường conic), Đại số tổ hợp và Xác suất cổ điển. 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương VI. Hàm số, đồ thị và ứng dụng',
      unit: 'Hàm số bậc hai, dấu tam thức bậc hai và phương trình quy về bậc hai',
      nlc: { biet: 'I.1', hieu: 'I.2' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết tọa độ đỉnh parabol, dấu của tam thức bậc hai và nghiệm của phương trình quy về bậc hai.',
      hieuSpec: '- Giải được bất phương trình bậc hai, phương trình chứa căn và tìm điều kiện tham số đơn giản.',
      vdSpec: '- Vận dụng hàm số bậc hai giải quyết các bài toán cực trị thực tế.'
    },
    {
      id: '2',
      topic: 'Chương VII. Phương pháp tọa độ trong mặt phẳng',
      unit: 'Đường thẳng trong mặt phẳng tọa độ',
      nlc: { biet: 'I.3' },
      ds: { biet: 'II.1a', hieu: 'II.1b' },
      bietSpec: '- Nhận biết vectơ pháp tuyến, vectơ chỉ phương, phương trình tổng quát và phương trình tham số của đường thẳng.',
      hieuSpec: '- Viết được phương trình đường thẳng, tính góc giữa hai đường thẳng và khoảng cách từ điểm đến đường thẳng.',
      vdSpec: '- Vận dụng phương trình đường thẳng giải quyết bài toán hình học phẳng.'
    },
    {
      id: '3',
      topic: 'Chương VII. Phương pháp tọa độ trong mặt phẳng',
      unit: 'Đường tròn trong mặt phẳng tọa độ',
      nlc: { biet: 'I.4', hieu: 'I.5' },
      ds: { biet: 'II.1c', hieu: 'II.1d' },
      tl: { vd: 'IV.3a (0,5đ), IV.3b (1đ)' },
      bietSpec: '- Nhận biết phương trình đường tròn $(x - a)^2 + (y - b)^2 = R^2$ và dạng khai triển $x^2 + y^2 - 2ax - 2by + c = 0$; xác định tâm $I(a; b)$ và bán kính $R$.',
      hieuSpec: '- Lập được phương trình đường tròn khi biết tâm và điểm đi qua, biết đường kính hoặc tiếp xúc với đường thẳng; viết phương trình tiếp tuyến tại một điểm.',
      vdSpec: '- Vận dụng phương trình đường tròn và tiếp tuyến để giải quyết các bài toán chuyển động, vùng phủ sóng, vị trí tương đối giữa đường thẳng và đường tròn.'
    },
    {
      id: '4',
      topic: 'Chương VII. Phương pháp tọa độ trong mặt phẳng',
      unit: 'Ba đường conic',
      nlc: { biet: 'I.6, I.7' },
      tln: { hieu: 'III.2' },
      bietSpec: '- Nhận biết phương trình chính tắc của elip $\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$, hypebol $\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1$ và parabol $y^2 = 2px$.',
      hieuSpec: '- Xác định được tiêu điểm, tiêu cự, độ dài trục lớn, trục nhỏ, đường chuẩn của ba đường conic.',
      vdSpec: '- Vận dụng tính chất quang học, hình học của elip và parabol giải bài toán thiết kế thực tế.'
    },
    {
      id: '5',
      topic: 'Chương VIII. Đại số tổ hợp',
      unit: 'Quy tắc đếm',
      nlc: { biet: 'I.8' },
      bietSpec: '- Nhận biết quy tắc cộng và quy tắc nhân trong các tình huống đếm cơ bản.',
      hieuSpec: '- Vận dụng phối hợp quy tắc cộng và quy tắc nhân để đếm số cách thực hiện một công việc.',
      vdSpec: '- Giải các bài toán đếm số tự nhiên, chọn phương án có điều kiện ràng buộc.'
    },
    {
      id: '6',
      topic: 'Chương VIII. Đại số tổ hợp',
      unit: 'Hoán vị, chỉnh hợp và tổ hợp',
      nlc: { biet: 'I.9' },
      ds: { biet: 'II.2a, II.2b', hieu: 'II.2c, II.2d' },
      tln: { hieu: 'III.3' },
      bietSpec: '- Nhận biết công thức tính số hoán vị $P_n = n!$, chỉnh hợp $A_n^k$ và tổ hợp $C_n^k$.',
      hieuSpec: '- Phân biệt được khi nào dùng hoán vị, chỉnh hợp hay tổ hợp để giải bài toán đếm chọn người, xếp vị trí, đếm hình hình học.',
      vdSpec: '- Vận dụng tổ hợp kết hợp quy tắc cộng, quy tắc nhân giải bài toán đếm nhiều trường hợp.'
    },
    {
      id: '7',
      topic: 'Chương VIII. Đại số tổ hợp',
      unit: 'Nhị thức Newton',
      nlc: { biet: 'I.10' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết công thức khai triển nhị thức Newton $(a + b)^n$ với $n = 4$ hoặc $n = 5$.',
      hieuSpec: '- Tìm được hệ số của $x^k$ hoặc số hạng không chứa $x$ trong khai triển nhị thức Newton bậc $4, 5$.',
      vdSpec: '- Vận dụng nhị thức Newton để tính tổng tổ hợp hoặc ước lượng giá trị gần đúng.'
    },
    {
      id: '8',
      topic: 'Chương IX. Tính xác suất theo định nghĩa cổ điển',
      unit: 'Biến cố và định nghĩa cổ điển của xác suất',
      nlc: { biet: 'I.11', hieu: 'I.12' },
      tln: { biet: 'III.4' },
      bietSpec: '- Nhận biết phép thử ngẫu nhiên, không gian mẫu $\\Omega$, biến cố và biến cố đối $\\overline{A}$.\n- Nhận biết công thức xác suất cổ điển $P(A) = \\frac{n(A)}{n(\\Omega)}$.',
      hieuSpec: '- Mô tả được không gian mẫu, tính được $n(\\Omega)$ và $n(A)$ trong các phép thử gieo xúc xắc, rút thẻ, chọn đối tượng.',
      vdSpec: '- Sử dụng biến cố đối để đơn giản hóa việc tính xác suất.'
    },
    {
      id: '9',
      topic: 'Chương IX. Tính xác suất theo định nghĩa cổ điển',
      unit: 'Thực hành tính xác suất theo định nghĩa cổ điển',
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết quy trình sử dụng phương pháp tổ hợp tính xác suất của biến cố.',
      hieuSpec: '- Tính được xác suất của các biến cố sơ cấp và biến cố hợp đơn giản.',
      vdSpec: '- Vận dụng quy tắc đếm, hoán vị, chỉnh hợp, tổ hợp và biến cố đối để tính xác suất các bài toán chọn học sinh, rút bi, chọn số có điều kiện.'
    }
  ]
});

// ============================================================================
// B. KHỐI 11 (4 MẪU CHUẨN KNTT: GK1, CK1, GK2, CK2)
// ============================================================================

export const TEMPLATE_TOAN_11_GK1_NEW: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_11_gk1',
  grade: '11',
  semester: 'Giữa kì I',
  title: 'Đề kiểm tra Giữa học kì I Môn Toán - Khối 11 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 11 GK1 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Chương I Hàm số lượng giác & phương trình lượng giác; Chương II Dãy số, Cấp số cộng và Cấp số nhân. 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương I. Hàm số lượng giác và phương trình lượng giác',
      unit: 'Giá trị lượng giác của góc lượng giác',
      nlc: { biet: 'I.1, I.2' },
      ds: { biet: 'II.1a', hieu: 'II.1b' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết khái niệm góc lượng giác, đơn vị đo độ và radian, đường tròn lượng giác.\n- Nhận biết giá trị lượng giác của góc lượng giác và dấu của các giá trị lượng giác theo góc phần tư.',
      hieuSpec: '- Tính được các giá trị lượng giác còn lại khi biết một giá trị lượng giác và khoảng của góc; tính độ dài cung tròn.',
      vdSpec: '- Vận dụng mối liên hệ các góc lượng giác có liên quan đặc biệt để rút gọn biểu thức.'
    },
    {
      id: '2',
      topic: 'Chương I. Hàm số lượng giác và phương trình lượng giác',
      unit: 'Công thức lượng giác',
      nlc: { biet: 'I.3', hieu: 'I.4' },
      ds: { biet: 'II.1c', hieu: 'II.1d' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết công thức cộng, công thức nhân đôi, công thức biến đổi tích thành tổng và tổng thành tích.',
      hieuSpec: '- Vận dụng các công thức lượng giác để tính giá trị biểu thức, rút gọn hoặc chứng minh đẳng thức lượng giác.',
      vdSpec: '- Giải các bài toán lượng giác tổng hợp gắn với góc trong tam giác hoặc dao động điều hòa.'
    },
    {
      id: '3',
      topic: 'Chương I. Hàm số lượng giác và phương trình lượng giác',
      unit: 'Hàm số lượng giác',
      nlc: { biet: 'I.5, I.6' },
      tln: { hieu: 'III.2' },
      bietSpec: '- Nhận biết tập xác định, tập giá trị, tính chẵn lẻ, tính tuần hoàn và chu kì của các hàm số $y = \\sin x$, $y = \\cos x$, $y = \\tan x$, $y = \\cot x$.',
      hieuSpec: '- Tìm được tập xác định, giá trị lớn nhất, giá trị nhỏ nhất và đọc được tính chất từ đồ thị của hàm số lượng giác.',
      vdSpec: '- Mô hình hóa hiện tượng tuần hoàn trong tự nhiên (thủy triều, đu quay, nhiệt độ theo mùa) bằng hàm số lượng giác.'
    },
    {
      id: '4',
      topic: 'Chương I. Hàm số lượng giác và phương trình lượng giác',
      unit: 'Phương trình lượng giác cơ bản',
      nlc: { hieu: 'I.7' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết công thức nghiệm của các phương trình lượng giác cơ bản $\\sin x = m$, $\\cos x = m$, $\\tan x = m$, $\\cot x = m$.',
      hieuSpec: '- Giải được phương trình lượng giác cơ bản và phương trình đưa về dạng cơ bản; tìm số nghiệm trên một đoạn cho trước.',
      vdSpec: '- Vận dụng phương trình lượng giác giải các bài toán thực tiễn về thời điểm đạt độ cao cực đại, số lần lặp lại trạng thái.'
    },
    {
      id: '5',
      topic: 'Chương II. Dãy số. Cấp số cộng và cấp số nhân',
      unit: 'Dãy số',
      nlc: { biet: 'I.8, I.9' },
      ds: { biet: 'II.2a', hieu: 'II.2b' },
      bietSpec: '- Nhận biết các cách cho một dãy số (công thức số hạng tổng quát, hệ thức truy hồi, liệt kê).\n- Nhận biết dãy số tăng, dãy số giảm và dãy số bị chặn.',
      hieuSpec: '- Tìm được các số hạng đầu tiên của dãy số và xét tính đơn điệu, tính bị chặn của một dãy số đơn giản.',
      vdSpec: '- Dự đoán và chứng minh công thức số hạng tổng quát của dãy số cho bởi hệ thức truy hồi.'
    },
    {
      id: '6',
      topic: 'Chương II. Dãy số. Cấp số cộng và cấp số nhân',
      unit: 'Cấp số cộng',
      nlc: { biet: 'I.10', hieu: 'I.11' },
      ds: { biet: 'II.2c', hieu: 'II.2d' },
      tln: { biet: 'III.3' },
      bietSpec: '- Nhận biết định nghĩa cấp số cộng, công sai $d$, công thức số hạng tổng quát $u_n = u_1 + (n-1)d$ và tổng $n$ số hạng đầu $S_n$.',
      hieuSpec: '- Xác định được $u_1$, $d$, $u_n$, $S_n$ khi biết các điều kiện ràng buộc giữa các số hạng của cấp số cộng.',
      vdSpec: '- Giải bài toán thực tiễn liên quan đến cấp số cộng (xếp ghế rạp hát, tăng lương định kì, trồng cây theo hàng).'
    },
    {
      id: '7',
      topic: 'Chương II. Dãy số. Cấp số cộng và cấp số nhân',
      unit: 'Cấp số nhân',
      nlc: { biet: 'I.12' },
      tln: { hieu: 'III.4' },
      tl: { vd: 'IV.3a (0,5đ), IV.3b (1đ)' },
      bietSpec: '- Nhận biết định nghĩa cấp số nhân, công bội $q$, công thức số hạng tổng quát $u_n = u_1 q^{n-1}$ và tổng $S_n = u_1 \\frac{1 - q^n}{1 - q}$ ($q \\ne 1$).',
      hieuSpec: '- Tìm được các yếu tố $u_1, q, n, S_n$ của cấp số nhân từ hệ phương trình điều kiện.',
      vdSpec: '- Vận dụng cấp số nhân giải các bài toán thực tiễn về lãi kép, tăng trưởng dân số, phân chia tế bào và độ nảy của quả bóng.'
    }
  ]
});

export const TEMPLATE_TOAN_11_CK1: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_11_ck1',
  grade: '11',
  semester: 'Cuối kì I',
  title: 'Đề kiểm tra Cuối học kì I Môn Toán - Khối 11 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 11 CK1 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Lượng giác, Dãy số - CSC - CSN, Mẫu số liệu ghép nhóm, Quan hệ song song trong không gian, Giới hạn và Hàm số liên tục. 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương I. Hàm số lượng giác và phương trình lượng giác',
      unit: 'Công thức lượng giác, hàm số và phương trình lượng giác cơ bản',
      nlc: { biet: 'I.1', hieu: 'I.2' },
      bietSpec: '- Nhận biết công thức lượng giác cơ bản, tập giá trị hàm số lượng giác và nghiệm phương trình lượng giác cơ bản.',
      hieuSpec: '- Biến đổi biểu thức lượng giác và giải phương trình lượng giác đưa về dạng cơ bản.',
      vdSpec: '- Tìm số nghiệm của phương trình lượng giác thuộc một khoảng hoặc đoạn cho trước.'
    },
    {
      id: '2',
      topic: 'Chương II. Dãy số. Cấp số cộng và cấp số nhân',
      unit: 'Dãy số, cấp số cộng, cấp số nhân',
      nlc: { biet: 'I.3' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết công thức số hạng tổng quát và tổng $n$ số hạng đầu của cấp số cộng, cấp số nhân.',
      hieuSpec: '- Tính được số hạng, công sai, công bội và tổng của cấp số cộng, cấp số nhân.',
      vdSpec: '- Vận dụng cấp số cộng, cấp số nhân vào bài toán thực tế.'
    },
    {
      id: '3',
      topic: 'Chương III. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
      unit: 'Mẫu số liệu ghép nhóm và các số đặc trưng đo xu thế trung tâm',
      nlc: { biet: 'I.4', hieu: 'I.5' },
      tln: { biet: 'III.2' },
      bietSpec: '- Nhận biết bảng tần số ghép nhóm, giá trị đại diện của nhóm, nhóm chứa mốt và nhóm chứa trung vị.',
      hieuSpec: '- Tính được số trung bình $\\bar{x}$, trung vị $M_e$, tứ phân vị $Q_1, Q_2, Q_3$ và mốt $M_o$ của mẫu số liệu ghép nhóm.',
      vdSpec: '- Giải thích ý nghĩa các số đặc trưng đo xu thế trung tâm để đánh giá, so sánh dữ liệu thực tiễn.'
    },
    {
      id: '4',
      topic: 'Chương IV. Quan hệ song song trong không gian',
      unit: 'Đường thẳng và mặt phẳng trong không gian',
      nlc: { biet: 'I.6' },
      bietSpec: '- Nhận biết các cách xác định mặt phẳng, hình chóp, hình tứ diện và khái niệm giao tuyến của hai mặt phẳng.',
      hieuSpec: '- Tìm được giao tuyến của hai mặt phẳng và giao điểm của đường thẳng với mặt phẳng.',
      vdSpec: '- Xác định thiết diện của hình chóp cắt bởi một mặt phẳng.'
    },
    {
      id: '5',
      topic: 'Chương IV. Quan hệ song song trong không gian',
      unit: 'Hai đường thẳng song song',
      nlc: { biet: 'I.7' },
      ds: { biet: 'II.1a', hieu: 'II.1b' },
      bietSpec: '- Nhận biết vị trí tương đối của hai đường thẳng trong không gian (cắt nhau, song song, chéo nhau).',
      hieuSpec: '- Vận dụng định lí về giao tuyến của ba mặt phẳng để chứng minh hai đường thẳng song song.',
      vdSpec: '- Xác định giao tuyến song song trong các hình chóp, hình lăng trụ.'
    },
    {
      id: '6',
      topic: 'Chương IV. Quan hệ song song trong không gian',
      unit: 'Đường thẳng và mặt phẳng song song',
      ds: { biet: 'II.1c', hieu: 'II.1d' },
      tl: { vd: 'IV.3a (0,5đ)' },
      bietSpec: '- Nhận biết điều kiện để đường thẳng song song với mặt phẳng.',
      hieuSpec: '- Chứng minh được đường thẳng song song với mặt phẳng dựa vào đường trung bình hoặc định lí Thalès.',
      vdSpec: '- Vận dụng tính chất đường thẳng song song với mặt phẳng để xác định giao tuyến và thiết diện.'
    },
    {
      id: '7',
      topic: 'Chương IV. Quan hệ song song trong không gian',
      unit: 'Hai mặt phẳng song song',
      nlc: { biet: 'I.8' },
      tl: { vd: 'IV.3b (1đ)' },
      bietSpec: '- Nhận biết điều kiện hai mặt phẳng song song, hình lăng trụ và hình hộp.',
      hieuSpec: '- Chứng minh hai mặt phẳng song song và tính chất giao tuyến với mặt phẳng thứ ba.',
      vdSpec: '- Vận dụng định lí Thalès trong không gian và hai mặt phẳng song song để tính tỉ số đoạn thẳng, diện tích thiết diện.'
    },
    {
      id: '8',
      topic: 'Chương IV. Quan hệ song song trong không gian',
      unit: 'Phép chiếu song song',
      nlc: { biet: 'I.9' },
      bietSpec: '- Nhận biết khái niệm và các tính chất cơ bản của phép chiếu song song (bảo toàn tính thẳng hàng, song song và tỉ số đoạn thẳng).',
      hieuSpec: '- Vẽ được hình biểu diễn của hình chóp, hình lăng trụ, hình hộp bằng phép chiếu song song.',
      vdSpec: '- Vận dụng tính chất bảo toàn tỉ số của phép chiếu song song vào bài toán thực tế.'
    },
    {
      id: '9',
      topic: 'Chương V. Giới hạn. Hàm số liên tục',
      unit: 'Giới hạn của dãy số',
      nlc: { biet: 'I.10' },
      ds: { biet: 'II.2a', hieu: 'II.2b' },
      tln: { hieu: 'III.3' },
      bietSpec: '- Nhận biết các giới hạn cơ bản của dãy số ($\\lim \\frac{1}{n^k} = 0$, $\\lim q^n = 0$ với $|q| < 1$) và tổng cấp số nhân lùi vô hạn.',
      hieuSpec: '- Tính được giới hạn dãy số dạng phân thức, chứa lũy thừa, chứa căn thức và tổng cấp số nhân lùi vô hạn.',
      vdSpec: '- Vận dụng tổng cấp số nhân lùi vô hạn giải bài toán hình học fractal hoặc bài toán chuyển động vô hạn.'
    },
    {
      id: '10',
      topic: 'Chương V. Giới hạn. Hàm số liên tục',
      unit: 'Giới hạn của hàm số',
      nlc: { biet: 'I.11', hieu: 'I.12' },
      ds: { biet: 'II.2c', hieu: 'II.2d' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết giới hạn hữu hạn, giới hạn một bên và giới hạn vô cực của hàm số tại một điểm và tại vô cực.',
      hieuSpec: '- Tính được giới hạn hàm số khử dạng vô định $\\frac{0}{0}$, $\\frac{\\infty}{\\infty}$ bằng phân tích nhân tử hoặc nhân lượng liên hợp.',
      vdSpec: '- Xác định tham số để hàm số có giới hạn hữu hạn tại điểm cho trước.'
    },
    {
      id: '11',
      topic: 'Chương V. Giới hạn. Hàm số liên tục',
      unit: 'Hàm số liên tục',
      tln: { hieu: 'III.4' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết định nghĩa hàm số liên tục tại một điểm, trên một khoảng và tính liên tục của các hàm đa thức, phân thức, lượng giác.',
      hieuSpec: '- Xét được tính liên tục của hàm số cho bởi nhiều công thức tại điểm chuyển giao.',
      vdSpec: '- Tìm tham số $m$ để hàm số liên tục trên $\\mathbb{R}$ hoặc vận dụng tính liên tục chứng minh phương trình có nghiệm trên một khoảng.'
    }
  ]
});

export const TEMPLATE_TOAN_11_GK2: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_11_gk2',
  grade: '11',
  semester: 'Giữa kì II',
  title: 'Đề kiểm tra Giữa học kì II Môn Toán - Khối 11 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 11 GK2 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Chương VI Hàm số mũ và hàm số lôgarit; Chương VII Quan hệ vuông góc trong không gian (Hai đường thẳng vuông góc, Đường thẳng vuông góc mặt phẳng, Phép chiếu vuông góc). 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương VI. Hàm số mũ và hàm số lôgarit',
      unit: 'Lũy thừa với số mũ thực',
      nlc: { biet: 'I.1, I.2' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết khái niệm lũy thừa với số mũ nguyên, số mũ hữu tỉ và số mũ thực; các tính chất phép tính lũy thừa.',
      hieuSpec: '- Rút gọn và tính giá trị biểu thức chứa lũy thừa với số mũ hữu tỉ và thực.',
      vdSpec: '- Vận dụng công thức lũy thừa giải bài toán tăng trưởng, lãi kép.'
    },
    {
      id: '2',
      topic: 'Chương VI. Hàm số mũ và hàm số lôgarit',
      unit: 'Lôgarit',
      nlc: { biet: 'I.3, I.4' },
      ds: { biet: 'II.1a', hieu: 'II.1b' },
      tln: { hieu: 'III.2' },
      bietSpec: '- Nhận biết khái niệm lôgarit $\\log_a b$ ($a > 0, a \\ne 1, b > 0$), lôgarit thập phân $\\log$, lôgarit tự nhiên $\\ln$ và các quy tắc tính lôgarit.',
      hieuSpec: '- Biến đổi, rút gọn biểu thức lôgarit, đổi cơ số và biểu diễn một lôgarit theo các lôgarit cho trước.',
      vdSpec: '- Vận dụng lôgarit giải các bài toán thực tế về độ pH, cường độ âm thanh (dB), độ lớn động đất (Richter).'
    },
    {
      id: '3',
      topic: 'Chương VI. Hàm số mũ và hàm số lôgarit',
      unit: 'Hàm số mũ và hàm số lôgarit',
      nlc: { biet: 'I.5', hieu: 'I.6' },
      ds: { biet: 'II.1c', hieu: 'II.1d' },
      bietSpec: '- Nhận biết dạng, tập xác định, tập giá trị, sự biến thiên và dạng đồ thị của hàm số mũ $y = a^x$ và hàm số lôgarit $y = \\log_a x$.',
      hieuSpec: '- Tìm tập xác định của hàm số lôgarit; so sánh các cơ số dựa vào đồ thị hàm số mũ và lôgarit.',
      vdSpec: '- Mô hình hóa và dự báo bằng hàm số mũ trong sinh học, tài chính.'
    },
    {
      id: '4',
      topic: 'Chương VI. Hàm số mũ và hàm số lôgarit',
      unit: 'Phương trình, bất phương trình mũ và lôgarit',
      nlc: { biet: 'I.7', hieu: 'I.8' },
      tl: { hieu: 'IV.1 (0,5đ)', vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết phương trình, bất phương trình mũ và lôgarit cơ bản.',
      hieuSpec: '- Giải được phương trình và bất phương trình mũ, lôgarit bằng phương pháp đưa về cùng cơ số, lôgarit hóa hoặc đặt ẩn phụ.',
      vdSpec: '- Vận dụng phương trình, bất phương trình mũ - lôgarit giải bài toán lãi suất ngân hàng, chu kì bán rã phóng xạ, tăng trưởng vi khuẩn.'
    },
    {
      id: '5',
      topic: 'Chương VII. Quan hệ vuông góc trong không gian',
      unit: 'Hai đường thẳng vuông góc',
      nlc: { biet: 'I.9, I.10' },
      tln: { biet: 'III.3' },
      bietSpec: '- Nhận biết định nghĩa góc giữa hai đường thẳng trong không gian và điều kiện hai đường thẳng vuông góc.',
      hieuSpec: '- Tính được góc giữa hai đường thẳng trong hình lập phương, hình chóp, hình lăng trụ bằng cách đưa về hai đường thẳng cắt nhau.',
      vdSpec: '- Chứng minh hai đường thẳng vuông góc thông qua tính chất tam giác và vectơ.'
    },
    {
      id: '6',
      topic: 'Chương VII. Quan hệ vuông góc trong không gian',
      unit: 'Đường thẳng vuông góc với mặt phẳng',
      nlc: { biet: 'I.11', hieu: 'I.12' },
      ds: { biet: 'II.2a, II.2b', hieu: 'II.2c, II.2d' },
      tl: { vd: 'IV.3a (0,5đ), IV.3b (1đ)' },
      bietSpec: '- Nhận biết điều kiện đường thẳng vuông góc với mặt phẳng, mối liên hệ giữa quan hệ song song và quan hệ vuông góc, định lí ba đường vuông góc.',
      hieuSpec: '- Chứng minh được đường thẳng vuông góc với mặt phẳng và suy ra hai đường thẳng vuông góc trong hình chóp, hình lăng trụ.',
      vdSpec: '- Vận dụng định lí ba đường vuông góc và đường thẳng vuông góc với mặt phẳng để xác định thiết diện vuông góc, chân đường cao và tính độ dài.'
    },
    {
      id: '7',
      topic: 'Chương VII. Quan hệ vuông góc trong không gian',
      unit: 'Phép chiếu vuông góc',
      tln: { hieu: 'III.4' },
      bietSpec: '- Nhận biết khái niệm phép chiếu vuông góc của một điểm, một đường thẳng lên mặt phẳng và khái niệm góc giữa đường thẳng với mặt phẳng.',
      hieuSpec: '- Xác định được hình chiếu vuông góc của đường thẳng lên mặt phẳng và tính góc giữa đường thẳng với mặt phẳng.',
      vdSpec: '- Vận dụng phép chiếu vuông góc tính diện tích hình chiếu và giải bài toán hình học không gian thực tế.'
    }
  ]
});

export const TEMPLATE_TOAN_11_CK2: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_11_ck2',
  grade: '11',
  semester: 'Cuối kì II',
  title: 'Đề kiểm tra Cuối học kì II Môn Toán - Khối 11 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 11 CK2 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Mũ & Lôgarit, Quan hệ vuông góc (hai mặt phẳng, khoảng cách, góc nhị diện, thể tích), Quy tắc tính xác suất và Đạo hàm. 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương VI. Hàm số mũ và hàm số lôgarit',
      unit: 'Hàm số mũ, hàm số lôgarit, phương trình và bất phương trình mũ - lôgarit',
      nlc: { biet: 'I.1', hieu: 'I.2' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết tập xác định, tính đơn điệu của hàm số mũ, lôgarit và nghiệm phương trình cơ bản.',
      hieuSpec: '- Giải được phương trình, bất phương trình mũ và lôgarit đưa về cùng cơ số hoặc đặt ẩn phụ.',
      vdSpec: '- Vận dụng giải bài toán thực tiễn về tăng trưởng mũ và tài chính.'
    },
    {
      id: '2',
      topic: 'Chương VII. Quan hệ vuông góc trong không gian',
      unit: 'Hai mặt phẳng vuông góc',
      nlc: { biet: 'I.3' },
      ds: { biet: 'II.1a', hieu: 'II.1b' },
      bietSpec: '- Nhận biết điều kiện hai mặt phẳng vuông góc và các tính chất cơ bản (hình lăng trụ đứng, hình hộp chữ nhật, hình chóp đều).',
      hieuSpec: '- Chứng minh hai mặt phẳng vuông góc và xác định đường cao của hình chóp có mặt bên vuông góc với đáy.',
      vdSpec: '- Vận dụng quan hệ hai mặt phẳng vuông góc vào bài toán dựng hình và tính toán.'
    },
    {
      id: '3',
      topic: 'Chương VII. Quan hệ vuông góc trong không gian',
      unit: 'Khoảng cách trong không gian',
      nlc: { hieu: 'I.4' },
      tln: { hieu: 'III.2' },
      tl: { vd: 'IV.3a (0,5đ)' },
      bietSpec: '- Nhận biết khái niệm khoảng cách từ một điểm đến mặt phẳng, giữa hai đường thẳng song song và giữa hai đường thẳng chéo nhau.',
      hieuSpec: '- Tính được khoảng cách từ chân đường cao (hoặc điểm bất kì) đến mặt phẳng trong hình chóp, hình lăng trụ.',
      vdSpec: '- Tính được khoảng cách giữa hai đường thẳng chéo nhau bằng phương pháp dựng đoạn vuông góc chung hoặc mặt phẳng song song.'
    },
    {
      id: '4',
      topic: 'Chương VII. Quan hệ vuông góc trong không gian',
      unit: 'Góc giữa đường thẳng và mặt phẳng, góc nhị diện',
      nlc: { biet: 'I.5' },
      ds: { biet: 'II.1c', hieu: 'II.1d' },
      bietSpec: '- Nhận biết góc giữa đường thẳng và mặt phẳng, khái niệm góc nhị diện và góc phẳng nhị diện.',
      hieuSpec: '- Xác định và tính được số đo góc giữa đường thẳng với mặt phẳng và số đo góc nhị diện trong hình chóp, lăng trụ.',
      vdSpec: '- Vận dụng góc nhị diện giải các bài toán thực tiễn về độ dốc mái nhà, mặt phẳng nghiêng.'
    },
    {
      id: '5',
      topic: 'Chương VII. Quan hệ vuông góc trong không gian',
      unit: 'Thể tích khối chóp, khối lăng trụ',
      nlc: { biet: 'I.6' },
      tl: { vd: 'IV.3b (1đ)' },
      bietSpec: '- Nhận biết công thức tính thể tích khối chóp $V = \\frac{1}{3}Sh$, khối chóp cụt đều và khối lăng trụ $V = Sh$.',
      hieuSpec: '- Tính được thể tích khối chóp và khối lăng trụ khi biết yếu tố góc hoặc khoảng cách.',
      vdSpec: '- Vận dụng thể tích khối đa diện giải bài toán tối ưu dung tích, vật liệu trong xây dựng và đời sống.'
    },
    {
      id: '6',
      topic: 'Chương VIII. Các quy tắc tính xác suất',
      unit: 'Biến cố hợp, biến cố giao, biến cố độc lập',
      nlc: { biet: 'I.7, I.8' },
      bietSpec: '- Nhận biết biến cố hợp $A \\cup B$, biến cố giao $A \\cap B$, hai biến cố xung khắc và hai biến cố độc lập.',
      hieuSpec: '- Xác định được quan hệ xung khắc, độc lập giữa các biến cố trong các phép thử ngẫu nhiên.',
      vdSpec: '- Diễn đạt biến cố phức hợp thông qua phép hợp, giao và biến cố đối của các biến cố sơ cấp.'
    },
    {
      id: '7',
      topic: 'Chương VIII. Các quy tắc tính xác suất',
      unit: 'Công thức cộng và công thức nhân xác suất',
      nlc: { hieu: 'I.9' },
      tln: { hieu: 'III.3' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết công thức cộng xác suất $P(A \\cup B) = P(A) + P(B) - P(AB)$ và công thức nhân cho hai biến cố độc lập $P(AB) = P(A)P(B)$.',
      hieuSpec: '- Tính được xác suất của biến cố hợp và biến cố giao khi biết xác suất các biến cố thành phần.',
      vdSpec: '- Vận dụng quy tắc cộng và nhân xác suất giải các bài toán thực tiễn về độ tin cậy hệ thống, kiểm tra chất lượng, xạ thủ bắn mục tiêu.'
    },
    {
      id: '8',
      topic: 'Chương IX. Đạo hàm',
      unit: 'Định nghĩa, ý nghĩa hình học của đạo hàm',
      nlc: { biet: 'I.10' },
      ds: { biet: 'II.2a', hieu: 'II.2b' },
      bietSpec: '- Nhận biết định nghĩa đạo hàm tại một điểm, ý nghĩa hình học (hệ số góc tiếp tuyến) và ý nghĩa vật lí (vận tốc tức thời).',
      hieuSpec: '- Viết được phương trình tiếp tuyến của đồ thị hàm số tại một điểm thuộc đồ thị.',
      vdSpec: '- Viết phương trình tiếp tuyến khi biết hệ số góc hoặc điều kiện song song/vuông góc với đường thẳng cho trước.'
    },
    {
      id: '9',
      topic: 'Chương IX. Đạo hàm',
      unit: 'Các quy tắc tính đạo hàm',
      nlc: { biet: 'I.11' },
      ds: { biet: 'II.2c', hieu: 'II.2d' },
      tln: { biet: 'III.4' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết công thức đạo hàm của hàm lũy thừa, lượng giác, mũ, lôgarit và quy tắc tính đạo hàm tổng, hiệu, tích, thương.',
      hieuSpec: '- Tính được đạo hàm của hàm hợp và giải phương trình, bất phương trình liên quan đến $y\'$.',
      vdSpec: '- Vận dụng đạo hàm tìm tốc độ thay đổi tức thời của đại lượng trong vật lí, kinh tế.'
    },
    {
      id: '10',
      topic: 'Chương IX. Đạo hàm',
      unit: 'Đạo hàm cấp hai',
      nlc: { biet: 'I.12' },
      bietSpec: '- Nhận biết khái niệm đạo hàm cấp hai $y\'\'$ và ý nghĩa cơ học (gia tốc tức thời $a(t) = s\'\'(t)$).',
      hieuSpec: '- Tính được đạo hàm cấp hai của hàm đa thức, hàm lượng giác, hàm mũ và hàm lôgarit.',
      vdSpec: '- Vận dụng đạo hàm cấp một và cấp hai giải bài toán chuyển động biến đổi.'
    }
  ]
});

// ============================================================================
// C. KHỐI 12 (4 MẪU CHUẨN KNTT: GK1, CK1, GK2, CK2)
// ============================================================================

export const TEMPLATE_TOAN_12_GK1_NEW: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_12_gk1',
  grade: '12',
  semester: 'Giữa kì I',
  title: 'Đề kiểm tra Giữa học kì I Môn Toán - Khối 12 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 12 GK1 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Chương I Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số; Chương II Vectơ trong không gian (mở đầu). 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
      unit: 'Tính đơn điệu và cực trị của hàm số',
      nlc: { biet: 'I.1, I.2', hieu: 'I.3' },
      ds: { biet: 'II.1a', hieu: 'II.1b' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết khoảng đồng biến, nghịch biến, điểm cực đại, điểm cực tiểu và giá trị cực trị từ bảng biến thiên hoặc đồ thị.',
      hieuSpec: '- Tìm được khoảng đơn điệu và điểm cực trị của hàm đa thức, hàm phân thức hữu tỉ bằng cách xét dấu $f\'(x)$.',
      vdSpec: '- Tìm tham số $m$ để hàm số đơn điệu trên một khoảng hoặc đạt cực trị thỏa mãn điều kiện cho trước.'
    },
    {
      id: '2',
      topic: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
      unit: 'Giá trị lớn nhất và giá trị nhỏ nhất của hàm số',
      nlc: { biet: 'I.4, I.5' },
      ds: { biet: 'II.1c', hieu: 'II.1d' },
      tln: { hieu: 'III.2' },
      bietSpec: '- Nhận biết định nghĩa giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên đoạn $[a; b]$ từ đồ thị hoặc bảng biến thiên.',
      hieuSpec: '- Tìm được GTLN, GTNN của hàm số liên tục trên đoạn $[a; b]$ hoặc trên khoảng mở.',
      vdSpec: '- Giải các bài toán tìm tham số liên quan đến GTLN, GTNN của hàm số trên một đoạn.'
    },
    {
      id: '3',
      topic: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
      unit: 'Đường tiệm cận của đồ thị hàm số',
      nlc: { biet: 'I.6, I.7', hieu: 'I.8' },
      tln: { biet: 'III.3' },
      bietSpec: '- Nhận biết đường tiệm cận đứng, tiệm cận ngang và tiệm cận xiên của đồ thị hàm số qua giới hạn hoặc bảng biến thiên.',
      hieuSpec: '- Xác định được phương trình các đường tiệm cận của đồ thị hàm phân thức $y = \\frac{ax + b}{cx + d}$ và $y = \\frac{ax^2 + bx + c}{px + q}$.',
      vdSpec: '- Vận dụng các đường tiệm cận giải bài toán tìm tham số và tính khoảng cách, diện tích hình tạo bởi các tiệm cận.'
    },
    {
      id: '4',
      topic: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
      unit: 'Khảo sát sự biến thiên và vẽ đồ thị hàm số',
      nlc: { biet: 'I.9', hieu: 'I.10' },
      ds: { biet: 'II.2a, II.2b', hieu: 'II.2c, II.2d' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết dạng đồ thị của hàm số bậc ba, hàm phân thức bậc nhất trên bậc nhất và hàm phân thức bậc hai trên bậc nhất.',
      hieuSpec: '- Khảo sát sự biến thiên, vẽ đồ thị và xác định dấu các hệ số $a, b, c, d$ từ hình dạng đồ thị hàm số.',
      vdSpec: '- Vận dụng đồ thị hàm số biện luận số nghiệm phương trình và tương giao đồ thị.'
    },
    {
      id: '5',
      topic: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
      unit: 'Ứng dụng đạo hàm giải quyết bài toán thực tiễn',
      tln: { hieu: 'III.4' },
      tl: { vd: 'IV.2 (1đ), IV.3a (0,5đ)' },
      bietSpec: '- Nhận biết tốc độ thay đổi tức thời của một đại lượng thông qua đạo hàm (vận tốc, chi phí cận biên, doanh thu cận biên).',
      hieuSpec: '- Thiết lập được hàm số mục tiêu biểu thị diện tích, thể tích, chi phí hoặc lợi nhuận theo một biến độc lập.',
      vdSpec: '- Vận dụng đạo hàm giải quyết trọn vẹn bài toán tối ưu hóa trong kinh tế, kĩ thuật, xây dựng và vật lí.'
    },
    {
      id: '6',
      topic: 'Chương II. Vectơ và hệ trục tọa độ trong không gian',
      unit: 'Vectơ trong không gian (mở đầu)',
      nlc: { biet: 'I.11, I.12' },
      tl: { vd: 'IV.3b (1đ)' },
      bietSpec: '- Nhận biết khái niệm vectơ trong không gian, quy tắc hình hộp, tổng hiệu vectơ và tích vô hướng của hai vectơ trong không gian.',
      hieuSpec: '- Thực hiện các phép toán vectơ trong hình hộp, hình lăng trụ, hình chóp và tính góc giữa hai vectơ.',
      vdSpec: '- Vận dụng vectơ trong không gian giải quyết bài toán tổng hợp lực cân bằng trong vật lí và kĩ thuật.'
    }
  ]
});

export const TEMPLATE_TOAN_12_CK1: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_12_ck1',
  grade: '12',
  semester: 'Cuối kì I',
  title: 'Đề kiểm tra Cuối học kì I Môn Toán - Khối 12 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 12 CK1 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Chương I Khảo sát hàm số & ứng dụng; Chương II Vectơ & Hệ trục tọa độ Oxyz; Chương III Các số đặc trưng đo độ phân tán của mẫu số liệu ghép nhóm. 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
      unit: 'Tính đơn điệu, cực trị, GTLN-GTNN, đường tiệm cận, khảo sát đồ thị và ứng dụng thực tiễn',
      nlc: { biet: 'I.1, I.2, I.3', hieu: 'I.4' },
      ds: { biet: 'II.1a, II.1b', hieu: 'II.1c, II.1d' },
      tln: { hieu: 'III.1' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết tính đơn điệu, cực trị, GTLN-GTNN, đường tiệm cận và dạng đồ thị hàm bậc ba, phân thức hữu tỉ.',
      hieuSpec: '- Khảo sát sự biến thiên, xác định các đường tiệm cận và tìm GTLN, GTNN của hàm số trên đoạn.',
      vdSpec: '- Vận dụng đạo hàm và khảo sát hàm số giải quyết các bài toán tối ưu hóa thực tiễn (kinh tế, kĩ thuật, hình học).'
    },
    {
      id: '2',
      topic: 'Chương II. Vectơ và hệ trục tọa độ trong không gian',
      unit: 'Vectơ trong không gian',
      nlc: { biet: 'I.5' },
      tln: { biet: 'III.2' },
      bietSpec: '- Nhận biết quy tắc hình hộp, phép cộng, trừ vectơ, tích vectơ với một số và tích vô hướng trong không gian.',
      hieuSpec: '- Biểu diễn một vectơ theo ba vectơ không đồng phẳng và tính tích vô hướng, góc giữa hai vectơ trong hình khối.',
      vdSpec: '- Vận dụng vectơ giải bài toán cân bằng lực treo vật trong không gian ba chiều.'
    },
    {
      id: '3',
      topic: 'Chương II. Vectơ và hệ trục tọa độ trong không gian',
      unit: 'Hệ trục tọa độ trong không gian',
      nlc: { biet: 'I.6, I.7' },
      ds: { biet: 'II.2a', hieu: 'II.2b' },
      bietSpec: '- Nhận biết tọa độ của điểm và vectơ trong hệ trục tọa độ $Oxyz$, hình chiếu của điểm lên các trục và mặt phẳng tọa độ.',
      hieuSpec: '- Xác định được tọa độ các đỉnh của hình hộp chữ nhật, hình chóp khi gắn hệ trục tọa độ $Oxyz$.',
      vdSpec: '- Mô hình hóa vị trí vật thể (máy bay, radar, camera an ninh) trong hệ trục tọa độ $Oxyz$.'
    },
    {
      id: '4',
      topic: 'Chương II. Vectơ và hệ trục tọa độ trong không gian',
      unit: 'Biểu thức tọa độ của các phép toán vectơ',
      nlc: { biet: 'I.8', hieu: 'I.9' },
      ds: { biet: 'II.2c', hieu: 'II.2d' },
      tln: { hieu: 'III.3' },
      tl: { hieu: 'IV.1 (0,5đ)', vd: 'IV.3a (0,5đ), IV.3b (1đ)' },
      bietSpec: '- Nhận biết biểu thức tọa độ của tổng, hiệu, tích với một số, tích vô hướng, độ dài vectơ, tọa độ trung điểm và trọng tâm tam giác.',
      hieuSpec: '- Tính được góc giữa hai vectơ, độ dài đoạn thẳng, tọa độ điểm thỏa mãn đẳng thức vectơ và tích có hướng hai vectơ.',
      vdSpec: '- Vận dụng biểu thức tọa độ vectơ giải các bài toán thực tiễn về quỹ đạo bay, góc quan sát, khoảng cách ngắn nhất trong không gian $Oxyz$.'
    },
    {
      id: '5',
      topic: 'Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
      unit: 'Khoảng biến thiên và khoảng tứ phân vị',
      nlc: { biet: 'I.10', hieu: 'I.11' },
      tln: { biet: 'III.4' },
      bietSpec: '- Nhận biết định nghĩa khoảng biến thiên $R$ và khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ của mẫu số liệu ghép nhóm.',
      hieuSpec: '- Tính được $Q_1, Q_3$ và khoảng tứ phân vị $\\Delta_Q$ từ bảng tần số ghép nhóm.',
      vdSpec: '- Giải thích ý nghĩa của khoảng tứ phân vị và sử dụng để phát hiện giá trị ngoại lệ trong dữ liệu thống kê.'
    },
    {
      id: '6',
      topic: 'Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
      unit: 'Phương sai và độ lệch chuẩn',
      nlc: { biet: 'I.12' },
      bietSpec: '- Nhận biết công thức tính phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm.',
      hieuSpec: '- Tính được phương sai và độ lệch chuẩn của mẫu số liệu ghép nhóm cho trước.',
      vdSpec: '- Vận dụng phương sai và độ lệch chuẩn so sánh mức độ rủi ro hoặc độ ổn định giữa hai tập dữ liệu thực tiễn.'
    }
  ]
});

export const TEMPLATE_TOAN_12_GK2: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_12_gk2',
  grade: '12',
  semester: 'Giữa kì II',
  title: 'Đề kiểm tra Giữa học kì II Môn Toán - Khối 12 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 12 GK2 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Chương IV Nguyên hàm và Tích phân; Chương V Phương pháp tọa độ trong không gian (Phương trình mặt phẳng, Phương trình đường thẳng). 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương IV. Nguyên hàm và tích phân',
      unit: 'Nguyên hàm',
      nlc: { biet: 'I.1, I.2', hieu: 'I.3' },
      tln: { biet: 'III.1' },
      bietSpec: '- Nhận biết khái niệm nguyên hàm, tính chất cơ bản và bảng nguyên hàm của các hàm số sơ cấp (lũy thừa, phân thức $\\frac{1}{x}$, lượng giác, hàm mũ).',
      hieuSpec: '- Tìm được nguyên hàm của hàm số kết hợp nhiều hạng tử và xác định hằng số $C$ theo điều kiện ban đầu $F(x_0) = y_0$.',
      vdSpec: '- Vận dụng nguyên hàm tìm hàm quãng đường $s(t)$ từ vận tốc $v(t)$ hoặc tìm hàm doanh thu, chi phí từ hàm cận biên.'
    },
    {
      id: '2',
      topic: 'Chương IV. Nguyên hàm và tích phân',
      unit: 'Tích phân',
      nlc: { biet: 'I.4, I.5' },
      ds: { biet: 'II.1a, II.1b', hieu: 'II.1c, II.1d' },
      tl: { hieu: 'IV.1 (0,5đ)' },
      bietSpec: '- Nhận biết định nghĩa tích phân $\\int_a^b f(x)\\,dx = F(b) - F(a)$ và các tính chất cơ bản của tích phân.',
      hieuSpec: '- Tính được tích phân của các hàm số đa thức, phân thức hữu tỉ đơn giản, lượng giác, hàm mũ và hàm chứa dấu giá trị tuyệt đối.',
      vdSpec: '- Vận dụng tích phân giải các bài toán thực tiễn về quãng đường chuyển động, lưu lượng dòng chảy và tăng trưởng tích lũy.'
    },
    {
      id: '3',
      topic: 'Chương IV. Nguyên hàm và tích phân',
      unit: 'Ứng dụng hình học của tích phân (diện tích hình phẳng, thể tích khối tròn xoay)',
      nlc: { biet: 'I.6', hieu: 'I.7' },
      tln: { hieu: 'III.2' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết công thức tính diện tích hình phẳng $S = \\int_a^b |f(x) - g(x)|\\,dx$ và thể tích khối tròn xoay $V = \\pi \\int_a^b [f(x)]^2\\,dx$.',
      hieuSpec: '- Tính được diện tích hình phẳng giới hạn bởi các đường cong cơ bản và thể tích vật thể tròn xoay khi quay quanh trục $Ox$.',
      vdSpec: '- Vận dụng ứng dụng hình học của tích phân giải các bài toán thực tế về diện tích hoa văn, cổng vòm, thể tích bồn chứa, chậu hoa.'
    },
    {
      id: '4',
      topic: 'Chương V. Phương pháp tọa độ trong không gian',
      unit: 'Phương trình mặt phẳng',
      nlc: { biet: 'I.8, I.9' },
      ds: { biet: 'II.2a', hieu: 'II.2b' },
      tln: { biet: 'III.3' },
      bietSpec: '- Nhận biết vectơ pháp tuyến $\\vec{n} = (A; B; C)$, phương trình tổng quát mặt phẳng $Ax + By + Cz + D = 0$, điều kiện hai mặt phẳng song song, vuông góc và công thức khoảng cách.',
      hieuSpec: '- Viết được phương trình mặt phẳng đi qua một điểm và biết VTPT (hoặc cặp VTCP), đi qua ba điểm không thẳng hàng; tính khoảng cách từ điểm đến mặt phẳng.',
      vdSpec: '- Vận dụng phương trình mặt phẳng giải quyết bài toán hình học và thực tiễn trong không gian $Oxyz$.'
    },
    {
      id: '5',
      topic: 'Chương V. Phương pháp tọa độ trong không gian',
      unit: 'Phương trình đường thẳng trong không gian',
      nlc: { biet: 'I.10, I.11', hieu: 'I.12' },
      ds: { biet: 'II.2c', hieu: 'II.2d' },
      tln: { hieu: 'III.4' },
      tl: { vd: 'IV.3a (0,5đ), IV.3b (1đ)' },
      bietSpec: '- Nhận biết vectơ chỉ phương $\\vec{u} = (a; b; c)$, phương trình tham số và phương trình chính tắc của đường thẳng trong không gian $Oxyz$.',
      hieuSpec: '- Viết được phương trình đường thẳng đi qua hai điểm, vuông góc với mặt phẳng hoặc song song với đường thẳng cho trước; xét vị trí tương đối giữa hai đường thẳng.',
      vdSpec: '- Vận dụng phương trình đường thẳng và mặt phẳng tìm tọa độ hình chiếu vuông góc, giao điểm và giải bài toán quỹ đạo chuyển động trong không gian.'
    }
  ]
});

export const TEMPLATE_TOAN_12_CK2: ExamMatrixTemplate = buildMathTemplate({
  id: 'matrix_toan_12_ck2',
  grade: '12',
  semester: 'Cuối kì II',
  title: 'Đề kiểm tra Cuối học kì II Môn Toán - Khối 12 (Chuẩn GDPT 2018 - THPT EDUPLAN AI)',
  badge: 'Khung 19 cột GDPT 2018 • Toán 12 CK2 (KNTT)',
  description: 'Khung ma trận 19 cột chuẩn GDPT 2018 (SGK Kết nối tri thức): Chương IV Nguyên hàm - Tích phân & Ứng dụng; Chương V Tọa độ không gian (Mặt phẳng, Đường thẳng, Góc, Mặt cầu); Chương VI Xác suất có điều kiện & Công thức Bayes. 28 lệnh hỏi (15 Biết - 10 Hiểu - 3 Vận dụng).',
  units: [
    {
      id: '1',
      topic: 'Chương IV. Nguyên hàm và tích phân',
      unit: 'Nguyên hàm, tích phân và ứng dụng hình học của tích phân',
      nlc: { biet: 'I.1, I.2', hieu: 'I.3' },
      ds: { biet: 'II.1a', hieu: 'II.1b' },
      tln: { biet: 'III.1' },
      tl: { vd: 'IV.2 (1đ)' },
      bietSpec: '- Nhận biết bảng nguyên hàm cơ bản, định nghĩa tích phân và công thức tính diện tích hình phẳng, thể tích khối tròn xoay.',
      hieuSpec: '- Tính được nguyên hàm, tích phân xác định và diện tích, thể tích của các hình phẳng, vật thể đơn giản.',
      vdSpec: '- Vận dụng tích phân giải bài toán thực tiễn về chuyển động biến đổi, diện tích kiến trúc và thể tích vật thể.'
    },
    {
      id: '2',
      topic: 'Chương V. Phương pháp tọa độ trong không gian',
      unit: 'Phương trình mặt phẳng',
      nlc: { biet: 'I.4' },
      ds: { biet: 'II.1c', hieu: 'II.1d' },
      bietSpec: '- Nhận biết vectơ pháp tuyến, phương trình tổng quát mặt phẳng và công thức khoảng cách từ điểm đến mặt phẳng.',
      hieuSpec: '- Viết được phương trình mặt phẳng và tính khoảng cách từ điểm đến mặt phẳng hoặc giữa hai mặt phẳng song song.',
      vdSpec: '- Vận dụng mặt phẳng giải bài toán khoảng cách và tương giao trong $Oxyz$.'
    },
    {
      id: '3',
      topic: 'Chương V. Phương pháp tọa độ trong không gian',
      unit: 'Phương trình đường thẳng',
      nlc: { biet: 'I.5, I.6' },
      tln: { hieu: 'III.2' },
      bietSpec: '- Nhận biết vectơ chỉ phương, phương trình tham số và phương trình chính tắc của đường thẳng trong $Oxyz$.',
      hieuSpec: '- Viết được phương trình đường thẳng và xét vị trí tương đối giữa hai đường thẳng (chéo nhau, cắt nhau, song song).',
      vdSpec: '- Tìm tọa độ giao điểm, hình chiếu vuông góc và giải bài toán đường đi ngắn nhất.'
    },
    {
      id: '4',
      topic: 'Chương V. Phương pháp tọa độ trong không gian',
      unit: 'Công thức tính góc trong không gian',
      nlc: { biet: 'I.7', hieu: 'I.8' },
      tln: { biet: 'III.3' },
      bietSpec: '- Nhận biết công thức tính côsin góc giữa hai đường thẳng, sin góc giữa đường thẳng với mặt phẳng và côsin góc giữa hai mặt phẳng.',
      hieuSpec: '- Tính được góc giữa hai đường thẳng, góc giữa đường thẳng với mặt phẳng và góc giữa hai mặt phẳng trong hệ trục tọa độ $Oxyz$.',
      vdSpec: '- Vận dụng công thức góc trong không gian giải các bài toán thực tiễn (góc nghiêng mái nhà, góc chiếu tia sáng, góc cất cánh của máy bay).'
    },
    {
      id: '5',
      topic: 'Chương V. Phương pháp tọa độ trong không gian',
      unit: 'Phương trình mặt cầu',
      nlc: { biet: 'I.9, I.10' },
      tl: { hieu: 'IV.1 (0,5đ)', vd: 'IV.3a (0,5đ)' },
      bietSpec: '- Nhận biết phương trình mặt cầu $(x - a)^2 + (y - b)^2 + (z - c)^2 = R^2$ và dạng khai triển; xác định tâm $I(a; b; c)$ và bán kính $R$.',
      hieuSpec: '- Viết được phương trình mặt cầu biết tâm và điểm đi qua, biết đường kính hoặc tiếp xúc với mặt phẳng.',
      vdSpec: '- Vận dụng phương trình mặt cầu giải quyết bài toán thực tiễn về vùng phủ sóng radar, định vị vệ tinh GPS và giao tuyến đường tròn.'
    },
    {
      id: '6',
      topic: 'Chương VI. Xác suất có điều kiện',
      unit: 'Xác suất có điều kiện',
      nlc: { biet: 'I.11', hieu: 'I.12' },
      ds: { biet: 'II.2a, II.2b', hieu: 'II.2c, II.2d' },
      bietSpec: '- Nhận biết khái niệm xác suất có điều kiện $P(A \\mid B) = \\frac{P(AB)}{P(B)}$ ($P(B) > 0$) và công thức nhân xác suất tổng quát.',
      hieuSpec: '- Tính được xác suất có điều kiện bằng công thức hoặc sơ đồ hình cây trong các bài toán rút không hoàn lại, kiểm tra sản phẩm.',
      vdSpec: '- Phân tích sơ đồ hình cây tính xác suất của các biến cố liên tiếp nhiều bước.'
    },
    {
      id: '7',
      topic: 'Chương VI. Xác suất có điều kiện',
      unit: 'Công thức xác suất toàn phần và công thức Bayes',
      tln: { hieu: 'III.4' },
      tl: { vd: 'IV.3b (1đ)' },
      bietSpec: '- Nhận biết công thức xác suất toàn phần $P(A) = P(B)P(A \\mid B) + P(\\overline{B})P(A \\mid \\overline{B})$ và công thức Bayes $P(B \\mid A) = \\frac{P(B)P(A \\mid B)}{P(A)}$.',
      hieuSpec: '- Áp dụng công thức xác suất toàn phần để tính xác suất của biến cố phụ thuộc vào hệ đầy đủ các giả thuyết.',
      vdSpec: '- Vận dụng công thức Bayes giải quyết các bài toán y khoa (xét nghiệm dương tính/âm tính giả), kiểm định chất lượng nhà máy và lọc thư rác.'
    }
  ]
});
