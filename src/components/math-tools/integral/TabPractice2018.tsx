import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Loader2,
  RotateCcw,
  Award,
  BookOpen
} from 'lucide-react';
import { MathView } from '../../MathView';
import { typesetMathJax } from '../../MarkdownRenderer';
import {
  PracticeQuiz2018,
  SharedCalculusContext,
  generatePracticeQuiz2018
} from './mathEngine';

interface TabPractice2018Props {
  sharedContext: SharedCalculusContext | null;
}

const STARTER_QUIZ_2018: PracticeQuiz2018 = {
  title: 'Bộ đề luyện tập chuẩn cấu trúc GDPT 2018 — Chương IV (SGK Kết nối tri thức)',
  part1: [
    {
      id: 'mc1',
      level: 'Nhận biết',
      prompt: 'Họ tất cả các nguyên hàm của hàm số $f(x) = 3x^2 - \\frac{2}{x} + \\sin x$ trên khoảng $(0; +\\infty)$ là:',
      options: [
        '$x^3 - 2\\ln x - \\cos x + C$',
        '$x^3 - 2\\ln x + \\cos x + C$',
        '$6x + \\frac{2}{x^2} + \\cos x + C$',
        '$x^3 + 2\\ln x - \\cos x + C$'
      ],
      correctIndex: 0,
      explanation: 'Áp dụng bảng nguyên hàm cơ bản SGK KNTT trên $(0; +\\infty)$: $\\int (3x^2 - \\frac{2}{x} + \\sin x)\\,dx = x^3 - 2\\ln|x| - \\cos x + C = x^3 - 2\\ln x - \\cos x + C$.'
    },
    {
      id: 'mc2',
      level: 'Thông hiểu',
      prompt: 'Cho $\\int_{1}^{4} f(x)\\,dx = 6$ và $\\int_{1}^{4} g(x)\\,dx = -2$. Giá trị của tích phân $I = \\int_{1}^{4} [2f(x) - 3g(x)]\\,dx$ bằng:',
      options: ['$18$', '$6$', '$14$', '$12$'],
      correctIndex: 0,
      explanation: 'Theo tính chất tuyến tính của tích phân: $I = 2\\int_1^4 f(x)\\,dx - 3\\int_1^4 g(x)\\,dx = 2(6) - 3(-2) = 12 + 6 = 18$.'
    },
    {
      id: 'mc3',
      level: 'Thông hiểu',
      prompt: 'Cho hình phẳng $(H)$ giới hạn bởi đồ thị hàm số $y = \\sqrt{x}$, trục hoành và hai đường thẳng $x = 0, x = 4$. Thể tích khối tròn xoay tạo thành khi quay $(H)$ quanh trục $Ox$ là:',
      options: ['$8\\pi$', '$4\\pi$', '$16\\pi$', '$\\frac{16\\pi}{3}$'],
      correctIndex: 0,
      explanation: 'Áp dụng công thức thể tích khối tròn xoay quanh $Ox$: $V = \\pi \\int_0^4 (\\sqrt{x})^2\\,dx = \\pi \\int_0^4 x\\,dx = \\pi \\left.\\frac{x^2}{2}\\right|_0^4 = 8\\pi$.'
    }
  ],
  part2: [
    {
      id: 'tf1',
      level: 'Thông hiểu',
      hasDerivativeGraph: true,
      stem: 'Cho hàm số $f(x)$ liên tục trên $[-1; 4]$ có đạo hàm $f\'(x)$ với đồ thị như hình vẽ bên dưới (biết diện tích miền hình phẳng phía trên trục $Ox$ trên $[-1; 2]$ là $S_1 = 5$ và diện tích miền phía dưới trục $Ox$ trên $[2; 4]$ là $S_2 = 2$). Xét tính Đúng/Sai của các khẳng định sau:',
      statements: [
        {
          label: 'a',
          text: '$\\int_{-1}^{2} f\'(x)\\,dx = 5$.',
          isTrue: true,
          explanation: 'Trên $[-1; 2]$, $f\'(x) \\ge 0$ nên $\\int_{-1}^{2} f\'(x)\\,dx = S_1 = 5$.'
        },
        {
          label: 'b',
          text: '$\\int_{2}^{4} f\'(x)\\,dx = 2$.',
          isTrue: false,
          explanation: 'Trên $[2; 4]$, đồ thị $f\'(x)$ nằm phía dưới trục hoành ($f\'(x) \\le 0$) nên $\\int_{2}^{4} f\'(x)\\,dx = -S_2 = -2$.'
        },
        {
          label: 'c',
          text: '$f(4) - f(-1) = 3$.',
          isTrue: true,
          explanation: '$f(4) - f(-1) = \\int_{-1}^{4} f\'(x)\\,dx = \\int_{-1}^{2} f\'(x)\\,dx + \\int_{2}^{4} f\'(x)\\,dx = 5 + (-2) = 3$.'
        },
        {
          label: 'd',
          text: 'Giá trị lớn nhất của $f(x)$ trên đoạn $[-1; 4]$ đạt tại $x = 4$.',
          isTrue: false,
          explanation: 'Vì $f\'(x) > 0$ trên $(-1; 2)$ và $f\'(x) < 0$ trên $(2; 4)$ nên $f(x)$ đạt giá trị lớn nhất trên $[-1; 4]$ tại $x = 2$.'
        }
      ]
    }
  ],
  part3: [
    {
      id: 'sa1',
      level: 'Vận dụng',
      prompt: 'Một ô tô đang chạy với vận tốc $20\\text{ m/s}$ thì người lái đạp phanh. Từ thời điểm đó, ô tô chuyển động chậm dần đều với vận tốc $v(t) = 20 - 5t$ ($\\text{m/s}$), trong đó $t$ là thời gian tính bằng giây kể từ lúc đạp phanh. Hỏi từ lúc đạp phanh đến khi dừng hẳn, ô tô còn di chuyển được bao nhiêu mét?',
      numericAnswer: 40,
      roundingHint: 'Nhập số nguyên (đơn vị: mét)',
      tolerance: 0.05,
      explanation: 'Xe dừng hẳn khi $v(t) = 0 \\Leftrightarrow 20 - 5t = 0 \\Leftrightarrow t = 4\\text{ (s)}$. Quãng đường đi được là $s = \\int_0^4 (20 - 5t)\\,dt = \\left.(20t - \\frac{5}{2}t^2)\\right|_0^4 = 80 - 40 = 40\\text{ (m)}$.'
    },
    {
      id: 'sa2',
      level: 'Vận dụng',
      prompt: 'Tính diện tích hình phẳng giới hạn bởi parabol $y = x^2$ và đường thẳng $y = 2x + 3$ (làm tròn kết quả đến hàng phần trăm).',
      numericAnswer: 10.67,
      roundingHint: 'Làm tròn đến hàng phần trăm (ví dụ: 10.67)',
      tolerance: 0.05,
      explanation: 'Phương trình hoành độ giao điểm: $x^2 = 2x + 3 \\Leftrightarrow x = -1$ hoặc $x = 3$. Diện tích $S = \\int_{-1}^{3} (2x + 3 - x^2)\\,dx = \\frac{32}{3} \\approx 10{,}67$.'
    }
  ]
};

const MOET_MH_2025_QUIZ: PracticeQuiz2018 = {
  title: 'Mẫu Đề Minh Họa Bộ GD&ĐT 2025 — Chương IV: Nguyên hàm & Tích phân (Chuẩn GDPT 2018)',
  part1: [
    {
      id: 'mh25_mc1',
      level: 'Nhận biết',
      prompt: 'Họ tất cả các nguyên hàm của hàm số $f(x) = e^x + 2x$ trên $\\mathbb{R}$ là:',
      options: [
        '$e^x + x^2 + C$',
        '$e^x + 2x^2 + C$',
        '$e^x + 2 + C$',
        '$\\frac{e^{x+1}}{x+1} + x^2 + C$'
      ],
      correctIndex: 0,
      explanation: 'Áp dụng bảng nguyên hàm cơ bản SGK KNTT: $\\int (e^x + 2x)\\,dx = e^x + x^2 + C$.'
    },
    {
      id: 'mh25_mc2',
      level: 'Nhận biết',
      prompt: 'Cho $F(x)$ là một nguyên hàm của hàm số $f(x)$ liên tục trên đoạn $[1; 3]$, biết $F(1) = 2$ và $F(3) = 9$. Giá trị của $\\int_{1}^{3} f(x)\\,dx$ bằng:',
      options: ['$7$', '$11$', '$-7$', '$18$'],
      correctIndex: 0,
      explanation: 'Theo định nghĩa tích phân (công thức Newton–Leibniz): $\\int_1^3 f(x)\\,dx = F(3) - F(1) = 9 - 2 = 7$.'
    },
    {
      id: 'mh25_mc3',
      level: 'Thông hiểu',
      prompt: 'Diện tích hình phẳng giới hạn bởi đồ thị hàm số $y = x^2 - 2x$, trục hoành và hai đường thẳng $x = 0, x = 3$ bằng:',
      options: ['$\\frac{8}{3}$', '$0$', '$\\frac{4}{3}$', '$\\frac{10}{3}$'],
      correctIndex: 0,
      explanation: 'Trên $[0; 2]$, $x^2 - 2x \\le 0$; trên $[2; 3]$, $x^2 - 2x \\ge 0$. Do đó $S = \\int_0^2 (2x - x^2)\\,dx + \\int_2^3 (x^2 - 2x)\\,dx = \\frac{4}{3} + \\frac{4}{3} = \\frac{8}{3}$.'
    },
    {
      id: 'mh25_mc4',
      level: 'Thông hiểu',
      prompt: 'Cho hình phẳng $(H)$ giới hạn bởi đường thẳng $y = 2x$, trục hoành và hai đường thẳng $x = 0, x = 3$. Thể tích khối tròn xoay tạo thành khi quay $(H)$ quanh trục $Ox$ là:',
      options: ['$36\\pi$', '$12\\pi$', '$18\\pi$', '$9\\pi$'],
      correctIndex: 0,
      explanation: 'Áp dụng công thức thể tích khối tròn xoay quanh $Ox$: $V = \\pi \\int_0^3 (2x)^2\\,dx = 4\\pi \\left.\\frac{x^3}{3}\\right|_0^3 = 36\\pi$.'
    }
  ],
  part2: [
    {
      id: 'mh25_tf1',
      level: 'Vận dụng',
      hasDerivativeGraph: false,
      stem: 'Một vật chuyển động thẳng trong $6$ giây với vận tốc $v(t) = 6t - t^2$ ($\\text{m/s}$), với $t \\in [0; 6]$ tính bằng giây. Xét tính Đúng/Sai của các khẳng định sau:',
      statements: [
        {
          label: 'a',
          text: 'Vật đạt vận tốc lớn nhất bằng $9\\text{ m/s}$ tại thời điểm $t = 3\\text{ s}$.',
          isTrue: true,
          explanation: 'Ta có $v\'(t) = 6 - 2t = 0 \\Leftrightarrow t = 3$. Trên $[0; 6]$, $\\max v(t) = v(3) = 18 - 9 = 9\\text{ m/s}$.'
        },
        {
          label: 'b',
          text: 'Gia tốc của vật tại thời điểm $t = 4\\text{ s}$ bằng $2\\text{ m/s}^2$.',
          isTrue: false,
          explanation: 'Gia tốc $a(t) = v\'(t) = 6 - 2t$, suy ra $a(4) = 6 - 8 = -2\\text{ m/s}^2$ (vật đang giảm tốc).'
        },
        {
          label: 'c',
          text: 'Quãng đường vật đi được trong $3$ giây đầu tiên là $18\\text{ m}$.',
          isTrue: true,
          explanation: 'Vì $v(t) \\ge 0$ trên $[0; 3]$ nên $s_1 = \\int_0^3 (6t - t^2)\\,dt = \\left.(3t^2 - \\frac{t^3}{3})\\right|_0^3 = 27 - 9 = 18\\text{ m}$.'
        },
        {
          label: 'd',
          text: 'Tổng quãng đường vật đi được trong cả $6$ giây là $36\\text{ m}$.',
          isTrue: true,
          explanation: 'Vì $v(t) \\ge 0$ trên $[0; 6]$ nên $s = \\int_0^6 (6t - t^2)\\,dt = \\left.(3t^2 - \\frac{t^3}{3})\\right|_0^6 = 108 - 72 = 36\\text{ m}$.'
        }
      ]
    }
  ],
  part3: [
    {
      id: 'mh25_sa1',
      level: 'Vận dụng',
      prompt: 'Một cổng chào hình parabol có chiều rộng chân cổng là $4\\text{ m}$ và chiều cao đỉnh cổng là $4\\text{ m}$, được mô hình hóa bởi parabol $y = 4 - x^2$ với $x \\in [-2; 2]$. Người ta trang trí toàn bộ mặt cổng với chi phí $300$ nghìn đồng/$\\text{m}^2$. Tính tổng chi phí trang trí (đơn vị: triệu đồng, làm tròn đến hàng phần mười).',
      numericAnswer: 3.2,
      roundingHint: 'Đơn vị: triệu đồng (ví dụ: 3.2)',
      tolerance: 0.05,
      explanation: 'Diện tích mặt cổng là $S = \\int_{-2}^{2} (4 - x^2)\\,dx = \\left.(4x - \\frac{x^3}{3})\\right|_{-2}^{2} = \\frac{32}{3}\\text{ m}^2$. Tổng chi phí là $\\frac{32}{3} \\times 0{,}3 = 3{,}2$ triệu đồng.'
    },
    {
      id: 'mh25_sa2',
      level: 'Vận dụng',
      prompt: 'Một chiếc bát dạng khối tròn xoay tạo thành khi quay hình phẳng giới hạn bởi $y = \\sqrt{x}$, trục hoành và đường thẳng $x = 4$ quanh trục $Ox$ (đơn vị trên trục là $\\text{dm}$). Tính dung tích của chiếc bát (đơn vị: lít, biết $1\\text{ dm}^3 = 1\\text{ lít}$, làm tròn đến hàng phần mười).',
      numericAnswer: 25.1,
      roundingHint: 'Làm tròn đến hàng phần mười (ví dụ: 25.1)',
      tolerance: 0.1,
      explanation: 'Thể tích chiếc bát là $V = \\pi \\int_0^4 (\\sqrt{x})^2\\,dx = \\pi \\left.\\frac{x^2}{2}\\right|_0^4 = 8\\pi \\approx 25{,}13\\text{ dm}^3 \\approx 25{,}1$ lít.'
    }
  ]
};

const MOET_TN_2025_QUIZ: PracticeQuiz2018 = {
  title: 'Mẫu Đề Chính Thức TN THPT 2025 — Chương IV (Chuẩn cấu trúc GDPT 2018)',
  part1: [
    {
      id: 'tn25_mc1',
      level: 'Nhận biết',
      prompt: 'Trên khoảng $(-\\frac{\\pi}{2}; \\frac{\\pi}{2})$, họ tất cả các nguyên hàm của hàm số $f(x) = \\frac{1}{\\cos^2 x} + 2^x$ là:',
      options: [
        '$\\tan x + \\frac{2^x}{\\ln 2} + C$',
        '$-\\cot x + \\frac{2^x}{\\ln 2} + C$',
        '$\\tan x + 2^x \\ln 2 + C$',
        '$-\\tan x + \\frac{2^x}{\\ln 2} + C$'
      ],
      correctIndex: 0,
      explanation: 'Áp dụng bảng nguyên hàm cơ bản: $\\int \\frac{1}{\\cos^2 x}\\,dx = \\tan x + C_1$ và $\\int 2^x\\,dx = \\frac{2^x}{\\ln 2} + C_2$.'
    },
    {
      id: 'tn25_mc2',
      level: 'Nhận biết',
      prompt: 'Biết $\\int_{0}^{2} f(x)\\,dx = 5$ và $\\int_{2}^{5} f(x)\\,dx = -3$. Giá trị của $\\int_{0}^{5} f(x)\\,dx$ bằng:',
      options: ['$2$', '$8$', '$-2$', '$-8$'],
      correctIndex: 0,
      explanation: 'Theo tính chất cộng đoạn của tích phân: $\\int_0^5 f(x)\\,dx = \\int_0^2 f(x)\\,dx + \\int_2^5 f(x)\\,dx = 5 + (-3) = 2$.'
    },
    {
      id: 'tn25_mc3',
      level: 'Thông hiểu',
      prompt: 'Diện tích hình phẳng giới hạn bởi đồ thị hàm số $y = e^x$, trục hoành và hai đường thẳng $x = 0, x = 1$ bằng:',
      options: ['$e - 1$', '$e$', '$e + 1$', '$1$'],
      correctIndex: 0,
      explanation: 'Vì $e^x > 0$ với mọi $x \\in [0; 1]$ nên $S = \\int_0^1 e^x\\,dx = \\left.e^x\\right|_0^1 = e - 1$.'
    },
    {
      id: 'tn25_mc4',
      level: 'Thông hiểu',
      prompt: 'Một vật thể nằm giữa hai mặt phẳng $x = 0$ và $x = 3$. Cắt vật thể bởi mặt phẳng vuông góc với trục $Ox$ tại điểm có hoành độ $x \\in [0; 3]$ ta được thiết diện là hình vuông có cạnh bằng $\\sqrt{x + 1}$. Thể tích vật thể bằng:',
      options: ['$\\frac{15}{2}$', '$\\frac{15\\pi}{2}$', '$\\frac{9}{2}$', '$12$'],
      correctIndex: 0,
      explanation: 'Diện tích mặt cắt là $S(x) = (\\sqrt{x + 1})^2 = x + 1$. Thể tích vật thể là $V = \\int_0^3 (x + 1)\\,dx = \\left.(\\frac{x^2}{2} + x)\\right|_0^3 = \\frac{9}{2} + 3 = \\frac{15}{2}$.'
    }
  ],
  part2: [
    {
      id: 'tn25_tf1',
      level: 'Vận dụng',
      hasDerivativeGraph: false,
      stem: 'Một bể nước ban đầu rỗng được bơm nước vào với lưu lượng $Q(t) = 12 - 2t$ ($\\text{m}^3/\\text{giờ}$) trong $6$ giờ liên tục ($0 \\le t \\le 6$). Xét tính Đúng/Sai của các khẳng định sau:',
      statements: [
        {
          label: 'a',
          text: 'Tại thời điểm bắt đầu bơm ($t = 0$), lưu lượng nước chảy vào bể là $12\\text{ m}^3/\\text{giờ}$.',
          isTrue: true,
          explanation: 'Thay $t = 0$ vào $Q(t)$ ta có $Q(0) = 12\\text{ m}^3/\\text{giờ}$.'
        },
        {
          label: 'b',
          text: 'Lượng nước chảy vào bể trong $2$ giờ đầu tiên là $20\\text{ m}^3$.',
          isTrue: true,
          explanation: '$V_1 = \\int_0^2 (12 - 2t)\\,dt = \\left.(12t - t^2)\\right|_0^2 = 24 - 4 = 20\\text{ m}^3$.'
        },
        {
          label: 'c',
          text: 'Lượng nước bơm thêm từ giờ thứ $2$ đến giờ thứ $6$ nhiều hơn lượng nước bơm trong $2$ giờ đầu.',
          isTrue: false,
          explanation: '$V_2 = \\int_2^6 (12 - 2t)\\,dt = (72 - 36) - 20 = 16\\text{ m}^3 < 20\\text{ m}^3$.'
        },
        {
          label: 'd',
          text: 'Sau $6$ giờ bơm, tổng thể tích nước trong bể là $36\\text{ m}^3$.',
          isTrue: true,
          explanation: '$V = \\int_0^6 (12 - 2t)\\,dt = \\left.(12t - t^2)\\right|_0^6 = 72 - 36 = 36\\text{ m}^3$.'
        }
      ]
    }
  ],
  part3: [
    {
      id: 'tn25_sa1',
      level: 'Vận dụng',
      prompt: 'Một bồn hoa đối xứng có viền giới hạn bởi hai parabol $y = x^2$ và $y = 2 - x^2$ (đơn vị trên trục là mét). Tính diện tích bồn hoa (đơn vị: $\\text{m}^2$, làm tròn đến hàng phần trăm).',
      numericAnswer: 2.67,
      roundingHint: 'Làm tròn đến hàng phần trăm (ví dụ: 2.67)',
      tolerance: 0.05,
      explanation: 'Hoành độ giao điểm: $x^2 = 2 - x^2 \\Leftrightarrow x = \\pm 1$. Diện tích $S = \\int_{-1}^{1} (2 - 2x^2)\\,dx = \\left.(2x - \\frac{2}{3}x^3)\\right|_{-1}^{1} = \\frac{8}{3} \\approx 2{,}67\\text{ m}^2$.'
    },
    {
      id: 'tn25_sa2',
      level: 'Vận dụng',
      prompt: 'Cho hình phẳng $(H)$ giới hạn bởi đồ thị hai hàm số $y = \\sqrt{x}$ và $y = \\frac{x}{2}$. Quay $(H)$ quanh trục $Ox$ thu được khối tròn xoay có thể tích $V = \\frac{a}{b}\\pi$ với $\\frac{a}{b}$ là phân số tối giản ($a, b \\in \\mathbb{N}^*$). Tính giá trị $a + b$.',
      numericAnswer: 11,
      roundingHint: 'Nhập số nguyên dương',
      tolerance: 0.01,
      explanation: 'Giao điểm tại $x = 0$ và $x = 4$. Thể tích khối tròn xoay rỗng lõi: $V = \\pi \\int_0^4 \\left[(\\sqrt{x})^2 - \\left(\\frac{x}{2}\\right)^2\\right]\\,dx = \\pi \\int_0^4 \\left(x - \\frac{x^2}{4}\\right)\\,dx = \\frac{8}{3}\\pi$. Suy ra $a = 8, b = 3 \\Rightarrow a + b = 11$.'
    }
  ]
};

const MOET_2023_2024_QUIZ: PracticeQuiz2018 = {
  title: 'Tuyển chọn Đề Bộ GD&ĐT 2023–2024 (Chuyển hóa chuẩn GDPT 2018)',
  part1: [
    {
      id: 'b2324_mc1',
      level: 'Nhận biết',
      prompt: 'Họ tất cả các nguyên hàm của hàm số $f(x) = 3x^2 - \\sin x$ trên $\\mathbb{R}$ là:',
      options: [
        '$x^3 + \\cos x + C$',
        '$x^3 - \\cos x + C$',
        '$6x - \\cos x + C$',
        '$x^3 + \\sin x + C$'
      ],
      correctIndex: 0,
      explanation: 'Vì $\\int 3x^2\\,dx = x^3 + C_1$ và $\\int (-\\sin x)\\,dx = \\cos x + C_2$ nên họ nguyên hàm là $x^3 + \\cos x + C$.'
    },
    {
      id: 'b2324_mc2',
      level: 'Nhận biết',
      prompt: 'Nếu $\\int_{1}^{3} f(x)\\,dx = 4$ thì giá trị của $\\int_{1}^{3} [3f(x) - 2]\\,dx$ bằng:',
      options: ['$8$', '$10$', '$14$', '$6$'],
      correctIndex: 0,
      explanation: 'Ta có $\\int_1^3 [3f(x) - 2]\\,dx = 3\\int_1^3 f(x)\\,dx - \\int_1^3 2\\,dx = 3(4) - 2(3 - 1) = 12 - 4 = 8$.'
    },
    {
      id: 'b2324_mc3',
      level: 'Thông hiểu',
      prompt: 'Diện tích hình phẳng giới hạn bởi parabol $y = x^2 - 2x$ và đường thẳng $y = x$ bằng:',
      options: ['$\\frac{9}{2}$', '$-\\frac{9}{2}$', '$9$', '$\\frac{3}{2}$'],
      correctIndex: 0,
      explanation: 'Phương trình hoành độ giao điểm: $x^2 - 2x = x \\Leftrightarrow x = 0$ hoặc $x = 3$. Diện tích $S = \\int_0^3 (3x - x^2)\\,dx = \\left.(\\frac{3}{2}x^2 - \\frac{x^3}{3})\\right|_0^3 = \\frac{9}{2}$.'
    },
    {
      id: 'b2324_mc4',
      level: 'Thông hiểu',
      prompt: 'Cho hình phẳng giới hạn bởi parabol $y = 1 - x^2$ và trục hoành quay quanh trục $Ox$. Thể tích khối tròn xoay tạo thành bằng:',
      options: ['$\\frac{16\\pi}{15}$', '$\\frac{4\\pi}{3}$', '$\\frac{8\\pi}{15}$', '$\\frac{32\\pi}{15}$'],
      correctIndex: 0,
      explanation: 'Hoành độ giao điểm với $Ox$ là $x = \\pm 1$. $V = \\pi \\int_{-1}^{1} (1 - x^2)^2\\,dx = 2\\pi \\int_0^1 (1 - 2x^2 + x^4)\\,dx = 2\\pi\\left(1 - \\frac{2}{3} + \\frac{1}{5}\\right) = \\frac{16\\pi}{15}$.'
    }
  ],
  part2: [
    {
      id: 'b2324_tf1',
      level: 'Thông hiểu',
      hasDerivativeGraph: true,
      stem: 'Cho hàm số $f(x)$ liên tục trên $[-1; 4]$ thỏa mãn $f(-1) = 1$ và có đồ thị đạo hàm $y = f\'(x)$ như hình vẽ (diện tích miền trên $Ox$ trên $[-1; 2]$ là $S_1 = 5$; diện tích miền dưới $Ox$ trên $[2; 4]$ là $S_2 = 2$). Xét tính Đúng/Sai của các khẳng định sau:',
      statements: [
        {
          label: 'a',
          text: '$f(2) = 6$.',
          isTrue: true,
          explanation: '$f(2) = f(-1) + \\int_{-1}^{2} f\'(x)\\,dx = 1 + S_1 = 1 + 5 = 6$.'
        },
        {
          label: 'b',
          text: '$f(4) = 8$.',
          isTrue: false,
          explanation: '$f(4) = f(2) + \\int_{2}^{4} f\'(x)\\,dx = 6 - S_2 = 6 - 2 = 4$.'
        },
        {
          label: 'c',
          text: '$\\int_{-1}^{4} |f\'(x)|\\,dx = 7$.',
          isTrue: true,
          explanation: '$\\int_{-1}^{4} |f\'(x)|\\,dx = S_1 + S_2 = 5 + 2 = 7$.'
        },
        {
          label: 'd',
          text: 'Hàm số $f(x)$ đạt cực đại trên khoảng $(-1; 4)$ tại $x = 2$.',
          isTrue: true,
          explanation: 'Vì $f\'(x)$ đổi dấu từ dương sang âm khi đi qua $x = 2$ nên $x = 2$ là điểm cực đại của $f(x)$.'
        }
      ]
    }
  ],
  part3: [
    {
      id: 'b2324_sa1',
      level: 'Vận dụng',
      prompt: 'Một vật thể nằm giữa hai mặt phẳng $x = -2$ và $x = 2$. Cắt vật thể bởi mặt phẳng vuông góc với trục $Ox$ tại hoành độ $x \\in [-2; 2]$ thu được thiết diện là tam giác đều cạnh $\\sqrt{4 - x^2}$. Tính thể tích vật thể (làm tròn đến hàng phần trăm).',
      numericAnswer: 4.62,
      roundingHint: 'Làm tròn đến hàng phần trăm (ví dụ: 4.62)',
      tolerance: 0.05,
      explanation: 'Diện tích mặt cắt $S(x) = \\frac{\\sqrt{3}}{4}(4 - x^2)$. Thể tích $V = \\frac{\\sqrt{3}}{4}\\int_{-2}^{2} (4 - x^2)\\,dx = \\frac{\\sqrt{3}}{4} \\cdot \\frac{32}{3} = \\frac{8\\sqrt{3}}{3} \\approx 4{,}62$.'
    },
    {
      id: 'b2324_sa2',
      level: 'Vận dụng',
      prompt: 'Chi phí cận biên để sản xuất sản phẩm thứ $x$ của một nhà máy là $C\'(x) = 0{,}06x^2 - 0{,}8x + 20$ (nghìn đồng). Tính chi phí tăng thêm khi nhà máy tăng sản lượng từ $10$ lên $20$ sản phẩm (đơn vị: nghìn đồng).',
      numericAnswer: 220,
      roundingHint: 'Nhập số nguyên (đơn vị: nghìn đồng)',
      tolerance: 0.1,
      explanation: '$\\Delta C = \\int_{10}^{20} (0{,}06x^2 - 0{,}8x + 20)\\,dx = \\left.(0{,}02x^3 - 0{,}4x^2 + 20x)\\right|_{10}^{20} = 400 - 180 = 220$ (nghìn đồng).'
    }
  ]
};

const MOET_TN_2026_L1_QUIZ: PracticeQuiz2018 = {
  title: 'Mẫu Đề TN THPT 2026 · Lần 1 (Đợt 1) — Chương IV: Nguyên hàm & Tích phân (GDPT 2018)',
  part1: [
    {
      id: 'tn26l1_mc1',
      level: 'Nhận biết',
      prompt: 'Họ tất cả các nguyên hàm của hàm số $f(x) = 3x^2 + 2x - 1$ trên $\\mathbb{R}$ là:',
      options: [
        '$x^3 + x^2 - x + C$',
        '$6x + 2 + C$',
        '$x^3 + 2x^2 - x + C$',
        '$3x^3 + x^2 - x + C$'
      ],
      correctIndex: 0,
      explanation: 'Áp dụng bảng nguyên hàm cơ bản SGK KNTT: $\\int (3x^2 + 2x - 1)\\,dx = x^3 + x^2 - x + C$.'
    },
    {
      id: 'tn26l1_mc2',
      level: 'Nhận biết',
      prompt: 'Cho $\\int_{1}^{2} f(x)\\,dx = 3$ và $\\int_{1}^{2} g(x)\\,dx = -4$. Giá trị của $\\int_{1}^{2} [g(x) + 2f(x)]\\,dx$ bằng:',
      options: ['$2$', '$-2$', '$10$', '$-5$'],
      correctIndex: 0,
      explanation: 'Theo tính chất tuyến tính của tích phân: $\\int_1^2 [g(x) + 2f(x)]\\,dx = \\int_1^2 g(x)\\,dx + 2\\int_1^2 f(x)\\,dx = -4 + 2(3) = 2$.'
    },
    {
      id: 'tn26l1_mc3',
      level: 'Thông hiểu',
      prompt: 'Diện tích hình phẳng giới hạn bởi hai parabol $y = x^2 - 2$ và $y = 2 - x^2$ bằng:',
      options: [
        '$\\frac{16\\sqrt{2}}{3}$',
        '$\\frac{8\\sqrt{2}}{3}$',
        '$\\frac{32}{3}$',
        '$4\\sqrt{2}$'
      ],
      correctIndex: 0,
      explanation: 'Hoành độ giao điểm: $x^2 - 2 = 2 - x^2 \\Leftrightarrow x = \\pm\\sqrt{2}$. Do đó $S = \\int_{-\\sqrt{2}}^{\\sqrt{2}} (4 - 2x^2)\\,dx = 2\\left.\\left(4x - \\frac{2}{3}x^3\\right)\\right|_0^{\\sqrt{2}} = \\frac{16\\sqrt{2}}{3}$.'
    },
    {
      id: 'tn26l1_mc4',
      level: 'Thông hiểu',
      prompt: 'Một vật thể nằm giữa hai mặt phẳng $x = -3$ và $x = 3$. Cắt vật thể bởi mặt phẳng vuông góc với trục $Ox$ tại điểm có hoành độ $x \\in [-3; 3]$ ta được thiết diện là hình vuông có cạnh bằng $\\sqrt{9 - x^2}$. Thể tích vật thể bằng:',
      options: ['$36$', '$36\\pi$', '$18$', '$72$'],
      correctIndex: 0,
      explanation: 'Diện tích mặt cắt $S(x) = (\\sqrt{9 - x^2})^2 = 9 - x^2$. Thể tích $V = \\int_{-3}^{3} (9 - x^2)\\,dx = 2\\left.\\left(9x - \\frac{x^3}{3}\\right)\\right|_0^3 = 2(27 - 9) = 36$.'
    }
  ],
  part2: [
    {
      id: 'tn26l1_tf1',
      level: 'Vận dụng',
      hasDerivativeGraph: false,
      stem: 'Trên một đoạn đường quốc lộ thẳng, một ô tô đang chuyển động với vận tốc $v_0 = 5\\text{ m/s}$ thì bắt đầu tăng tốc với gia tốc $a(t) = t + 2$ ($\\text{m/s}^2$), trong đó $t$ là thời gian tính bằng giây kể từ lúc bắt đầu tăng tốc ($0 \\le t \\le 6$). Xét tính Đúng/Sai của các khẳng định sau:',
      statements: [
        {
          label: 'a',
          text: 'Hàm số vận tốc của ô tô tại thời điểm $t$ là $v(t) = \\frac{1}{2}t^2 + 2t + 5$ ($\\text{m/s}$).',
          isTrue: true,
          explanation: 'Vì $v(t) = \\int a(t)\\,dt = \\int (t + 2)\\,dt = \\frac{1}{2}t^2 + 2t + C$ và $v(0) = 5 \\Rightarrow C = 5$.'
        },
        {
          label: 'b',
          text: 'Tại thời điểm $t = 4\\text{ s}$, vận tốc của ô tô bằng $21\\text{ m/s}$.',
          isTrue: true,
          explanation: 'Thay $t = 4$ vào $v(t)$: $v(4) = \\frac{1}{2}(4^2) + 2(4) + 5 = 8 + 8 + 5 = 21\\text{ m/s}$.'
        },
        {
          label: 'c',
          text: 'Quãng đường ô tô đi được trong $3$ giây đầu tiên kể từ lúc tăng tốc là $24\\text{ m}$.',
          isTrue: false,
          explanation: '$s_1 = \\int_0^3 \\left(\\frac{1}{2}t^2 + 2t + 5\\right)\\,dt = \\left.\\left(\\frac{t^3}{6} + t^2 + 5t\\right)\\right|_0^3 = 4{,}5 + 9 + 15 = 28{,}5\\text{ m}$.'
        },
        {
          label: 'd',
          text: 'Quãng đường ô tô đi được trong cả $6$ giây tăng tốc bằng $102\\text{ m}$.',
          isTrue: true,
          explanation: '$s = \\int_0^6 \\left(\\frac{1}{2}t^2 + 2t + 5\\right)\\,dt = \\left.\\left(\\frac{t^3}{6} + t^2 + 5t\\right)\\right|_0^6 = 36 + 36 + 30 = 102\\text{ m}$.'
        }
      ]
    }
  ],
  part3: [
    {
      id: 'tn26l1_0101_sa',
      level: 'Vận dụng',
      diagramType: 'tn2026_0101',
      prompt: '[Đề TN THPT 2026 · Lần 1 – Mã đề 0101] Để chế tác một hạt cườm, người ta lấy một khối vật thể có dạng một khối tròn xoay được tạo thành khi quay hình phẳng giới hạn bởi trục $Ox$ và nửa trên của elip $\\frac{x^2}{1{,}5^2} + \\frac{y^2}{1^2} = 1$ (một đơn vị dài trên mỗi trục tọa độ tương ứng với $1\\text{ cm}$ trong thực tế) quanh trục $Ox$; sau đó khoan dọc theo trục xoay. Lỗ khoan có dạng hình trụ với bán kính $0{,}2\\text{ cm}$ và có trục nằm trên trục xoay. Phần còn lại sau khi khoan là hạt cườm, có dạng một khối tròn xoay. Tính thể tích của hạt cườm đó theo đơn vị $\\text{cm}^3$ (không làm tròn các phép tính trung gian, chỉ làm tròn kết quả cuối cùng đến hàng phần trăm).',
      numericAnswer: 5.91,
      roundingHint: 'Làm tròn đến hàng phần trăm (ví dụ: 5.91)',
      tolerance: 0.02,
      explanation: 'Từ phương trình elip $\\frac{x^2}{1{,}5^2} + \\frac{y^2}{1^2} = 1 \\Rightarrow y^2 = 1 - \\frac{4}{9}x^2$. Giao điểm của nửa trên elip và đường thẳng $y = 0{,}2$ thỏa mãn $1 - \\frac{4}{9}x^2 = 0{,}04 \\Leftrightarrow x^2 = \\frac{54}{25} \\Leftrightarrow x = \\pm\\frac{3\\sqrt{6}}{5}$. Thể tích hạt cườm là $V = \\pi \\int_{-\\frac{3\\sqrt{6}}{5}}^{\\frac{3\\sqrt{6}}{5}} \\left[\\left(1 - \\frac{4}{9}x^2\\right) - 0{,}2^2\\right]\\,dx = 2\\pi \\int_0^{\\frac{3\\sqrt{6}}{5}} \\left(\\frac{24}{25} - \\frac{4}{9}x^2\\right)\\,dx = \\frac{96\\sqrt{6}}{125}\\pi \\approx 5{,}91\\text{ cm}^3$.'
    },
    {
      id: 'tn26l1_sa1',
      level: 'Vận dụng',
      prompt: 'Một nghệ nhân chế tác một hạt cườm từ khối cầu gỗ đặc bán kính $R = 5\\text{ cm}$ bằng cách khoan một lỗ hình trụ có bán kính đáy $r = 3\\text{ cm}$ xuyên qua tâm khối cầu. Thể tích phần gỗ còn lại của hạt cườm có dạng $V = \\frac{a}{b}\\pi$ ($\\text{cm}^3$) với $\\frac{a}{b}$ là phân số tối giản ($a, b \\in \\mathbb{N}^*$). Tính $a + b$.',
      numericAnswer: 259,
      roundingHint: 'Nhập số nguyên dương',
      tolerance: 0.01,
      explanation: 'Giao điểm giữa đường tròn $y = \\sqrt{25 - x^2}$ và đường thẳng $y = 3$ có hoành độ $x = \\pm 4$. Thể tích phần gỗ còn lại: $V = \\pi \\int_{-4}^{4} \\left[(25 - x^2) - 3^2\\right]\\,dx = \\pi \\int_{-4}^{4} (16 - x^2)\\,dx = \\frac{256}{3}\\pi$. Suy ra $a = 256, b = 3 \\Rightarrow a + b = 259$.'
    },
    {
      id: 'tn26l1_sa2',
      level: 'Vận dụng',
      prompt: 'Một ô tô đang chạy với vận tốc $5\\text{ m/s}$ thì tăng tốc đều với vận tốc $v(t) = 2{,}5t + 5$ ($\\text{m/s}$) trong $4$ giây đầu tiên ($0 \\le t \\le 4$), sau đó giữ nguyên vận tốc đạt được trong $6$ giây tiếp theo. Tính tổng quãng đường ô tô đi được trong cả $10$ giây (đơn vị: mét).',
      numericAnswer: 130,
      roundingHint: 'Nhập số nguyên (đơn vị: mét)',
      tolerance: 0.05,
      explanation: 'Quãng đường $4$ giây đầu: $s_1 = \\int_0^4 (2{,}5t + 5)\\,dt = \\left.(1{,}25t^2 + 5t)\\right|_0^4 = 40\\text{ m}$. Vận tốc sau $4$ giây là $v(4) = 15\\text{ m/s}$, nên $6$ giây sau đi được $s_2 = 15 \\times 6 = 90\\text{ m}$. Tổng quãng đường $s = 40 + 90 = 130\\text{ m}$.'
    }
  ]
};

const MOET_TN_2026_L2_QUIZ: PracticeQuiz2018 = {
  title: 'Mẫu Đề TN THPT 2026 · Lần 2 (Đợt 2) — Chương IV: Nguyên hàm & Tích phân (GDPT 2018)',
  part1: [
    {
      id: 'tn26l2_mc1',
      level: 'Nhận biết',
      prompt: 'Trên khoảng $(0; \\pi)$, họ tất cả các nguyên hàm của hàm số $f(x) = 3^x - \\frac{1}{\\sin^2 x}$ là:',
      options: [
        '$\\frac{3^x}{\\ln 3} + \\cot x + C$',
        '$\\frac{3^x}{\\ln 3} - \\cot x + C$',
        '$3^x \\ln 3 + \\cot x + C$',
        '$\\frac{3^x}{\\ln 3} + \\tan x + C$'
      ],
      correctIndex: 0,
      explanation: 'Áp dụng bảng nguyên hàm cơ bản: $\\int 3^x\\,dx = \\frac{3^x}{\\ln 3} + C_1$ và $\\int \\left(-\\frac{1}{\\sin^2 x}\\right)\\,dx = \\cot x + C_2$.'
    },
    {
      id: 'tn26l2_mc2',
      level: 'Nhận biết',
      prompt: 'Biết $\\int_{0}^{3} f(x)\\,dx = 7$ và $\\int_{3}^{6} f(x)\\,dx = -2$. Giá trị của $\\int_{0}^{6} [f(x) + 1]\\,dx$ bằng:',
      options: ['$11$', '$5$', '$15$', '$8$'],
      correctIndex: 0,
      explanation: 'Ta có $\\int_0^6 f(x)\\,dx = 7 + (-2) = 5$, suy ra $\\int_0^6 [f(x) + 1]\\,dx = 5 + \\int_0^6 1\\,dx = 5 + 6 = 11$.'
    },
    {
      id: 'tn26l2_mc3',
      level: 'Thông hiểu',
      prompt: 'Diện tích hình phẳng giới hạn bởi parabol $y = 4x - x^2$ và đường thẳng $y = x$ bằng:',
      options: ['$\\frac{9}{2}$', '$9$', '$\\frac{27}{2}$', '$\\frac{5}{2}$'],
      correctIndex: 0,
      explanation: 'Hoành độ giao điểm: $4x - x^2 = x \\Leftrightarrow x = 0$ hoặc $x = 3$. Diện tích $S = \\int_0^3 (3x - x^2)\\,dx = \\left.\\left(\\frac{3}{2}x^2 - \\frac{x^3}{3}\\right)\\right|_0^3 = \\frac{27}{2} - 9 = \\frac{9}{2}$.'
    },
    {
      id: 'tn26l2_mc4',
      level: 'Thông hiểu',
      prompt: 'Cho hình phẳng $(H)$ giới hạn bởi đường cong $x = \\sqrt{y + 1}$, trục tung $Oy$ và hai đường thẳng $y = 0, y = 3$. Thể tích khối tròn xoay tạo thành khi quay $(H)$ quanh trục $Oy$ là:',
      options: ['$\\frac{15\\pi}{2}$', '$\\frac{15}{2}$', '$6\\pi$', '$15\\pi$'],
      correctIndex: 0,
      explanation: 'Áp dụng công thức thể tích khối tròn xoay quanh $Oy$: $V = \\pi \\int_0^3 (\\sqrt{y + 1})^2\\,dy = \\pi \\int_0^3 (y + 1)\\,dy = \\pi\\left.\\left(\\frac{y^2}{2} + y\\right)\\right|_0^3 = \\frac{15\\pi}{2}$.'
    }
  ],
  part2: [
    {
      id: 'tn26l2_tf1',
      level: 'Vận dụng',
      hasDerivativeGraph: false,
      stem: 'Người ta dùng một máy bơm để bơm nước vào một bể chứa ban đầu rỗng. Tính từ lúc bắt đầu hoạt động, tại thời điểm $t$ giờ ($0 \\le t \\le 8$), tốc độ bơm nước của máy là $f(t) = 8t - t^2$ ($\\text{m}^3/\\text{giờ}$). Xét tính Đúng/Sai của các khẳng định sau:',
      statements: [
        {
          label: 'a',
          text: 'Tốc độ bơm nước đạt giá trị lớn nhất bằng $16\\text{ m}^3/\\text{giờ}$ tại thời điểm $t = 4$ giờ.',
          isTrue: true,
          explanation: 'Ta có $f\'(t) = 8 - 2t = 0 \\Leftrightarrow t = 4$. Trên $[0; 8]$, $\\max f(t) = f(4) = 32 - 16 = 16\\text{ m}^3/\\text{giờ}$.'
        },
        {
          label: 'b',
          text: 'Lượng nước bơm vào bể trong $3$ giờ đầu tiên là $27\\text{ m}^3$.',
          isTrue: true,
          explanation: '$V_1 = \\int_0^3 (8t - t^2)\\,dt = \\left.\\left(4t^2 - \\frac{t^3}{3}\\right)\\right|_0^3 = 36 - 9 = 27\\text{ m}^3$.'
        },
        {
          label: 'c',
          text: 'Lượng nước bơm thêm từ giờ thứ $3$ đến giờ thứ $6$ ít hơn lượng nước bơm trong $3$ giờ đầu.',
          isTrue: false,
          explanation: '$V_2 = \\int_3^6 (8t - t^2)\\,dt = (144 - 72) - 27 = 45\\text{ m}^3 > 27\\text{ m}^3$.'
        },
        {
          label: 'd',
          text: 'Sau $6$ giờ bơm liên tục, thể tích nước có trong bể là $72\\text{ m}^3$.',
          isTrue: true,
          explanation: '$V = \\int_0^6 (8t - t^2)\\,dt = \\left.\\left(4t^2 - \\frac{t^3}{3}\\right)\\right|_0^6 = 144 - 72 = 72\\text{ m}^3$.'
        }
      ]
    }
  ],
  part3: [
    {
      id: 'tn26l2_0110_sa',
      level: 'Vận dụng',
      diagramType: 'tn2026_0110',
      prompt: '[Đề TN THPT 2026 · Lần 2 – Mã đề 0110] Trên mặt phẳng với hệ tọa độ $Oxy$ (một đơn vị độ dài trên mỗi trục tương ứng với $1\\text{ cm}$ trong thực tế), gọi $(H)$ là hình phẳng được tô đậm, giới hạn bởi đường elip $\\frac{x^2}{256} + \\frac{y^2}{48} = 1$ và đường tròn tâm $O$ có bán kính $10$ (xem hình minh họa bên dưới). Vật thể có dạng khối tròn xoay được tạo thành khi quay hình phẳng $(H)$ quanh trục hoành. Thể tích của vật thể nói trên bằng bao nhiêu $\\text{cm}^3$ (không làm tròn các phép tính trung gian, chỉ làm tròn kết quả cuối cùng đến hàng đơn vị)?',
      numericAnswer: 1743,
      roundingHint: 'Làm tròn đến hàng đơn vị (ví dụ: 1743)',
      tolerance: 1,
      explanation: 'Phương trình nửa trên đường tròn tâm $O$ bán kính $10$ là $y^2 = 100 - x^2$; phương trình nửa trên elip là $y^2 = 48 - \\frac{3}{16}x^2$. Phương trình hoành độ giao điểm: $100 - x^2 = 48 - \\frac{3}{16}x^2 \\Leftrightarrow \\frac{13}{16}x^2 = 52 \\Leftrightarrow x^2 = 64 \\Leftrightarrow x = \\pm 8$. Thể tích khối tròn xoay: $V = \\pi \\int_{-8}^{8} \\left[(100 - x^2) - \\left(48 - \\frac{3}{16}x^2\\right)\\right]\\,dx = \\pi \\int_{-8}^{8} \\left(52 - \\frac{13}{16}x^2\\right)\\,dx = \\frac{1664\\pi}{3} \\approx 1742{,}54 \\approx 1743\\text{ cm}^3$.'
    },
    {
      id: 'tn26l2_sa1',
      level: 'Vận dụng',
      prompt: 'Một bình gốm trang trí có lòng trong là khối tròn xoay tạo thành khi quay hình phẳng giới hạn bởi đường cong $x = \\sqrt{y + 1}$, trục tung $Oy$ và hai đường thẳng $y = 0, y = 3$ quanh trục $Oy$ (đơn vị trên trục tọa độ là $\\text{dm}$). Tính dung tích lòng trong của bình gốm (đơn vị: lít, biết $1\\text{ dm}^3 = 1\\text{ lít}$, làm tròn đến hàng phần mười).',
      numericAnswer: 23.6,
      roundingHint: 'Làm tròn đến hàng phần mười (ví dụ: 23.6)',
      tolerance: 0.1,
      explanation: 'Thể tích lòng trong bình gốm là $V = \\pi \\int_0^3 (y + 1)\\,dy = \\frac{15\\pi}{2} \\approx 23{,}56\\text{ dm}^3 \\approx 23{,}6$ lít.'
    },
    {
      id: 'tn26l2_sa2',
      level: 'Vận dụng',
      prompt: 'Một vật thể nằm giữa hai mặt phẳng $x = 0$ và $x = 4$. Cắt vật thể bởi mặt phẳng vuông góc với trục $Ox$ tại điểm có hoành độ $x \\in [0; 4]$ thu được thiết diện là tam giác đều cạnh $\\sqrt{x + 2}$. Tính thể tích vật thể đó (làm tròn đến hàng phần trăm).',
      numericAnswer: 6.93,
      roundingHint: 'Làm tròn đến hàng phần trăm (ví dụ: 6.93)',
      tolerance: 0.05,
      explanation: 'Diện tích mặt cắt $S(x) = \\frac{\\sqrt{3}}{4}(x + 2)$. Thể tích $V = \\frac{\\sqrt{3}}{4}\\int_0^4 (x + 2)\\,dx = \\frac{\\sqrt{3}}{4}\\left.\\left(\\frac{x^2}{2} + 2x\\right)\\right|_0^4 = 4\\sqrt{3} \\approx 6{,}93$.'
    }
  ]
};

const MOET_QUIZ_BANK_2018: Array<{ id: string; label: string; tag: string; quiz: PracticeQuiz2018 }> = [
  { id: 'tn2026_l1', label: 'Bộ 1 · Đề TN 2026 (Lần 1)', tag: 'Bộ GD&ĐT 2026', quiz: MOET_TN_2026_L1_QUIZ },
  { id: 'tn2026_l2', label: 'Bộ 2 · Đề TN 2026 (Lần 2)', tag: 'Bộ GD&ĐT 2026', quiz: MOET_TN_2026_L2_QUIZ },
  { id: 'mh2025', label: 'Bộ 3 · Đề Minh họa 2025', tag: 'Bộ GD&ĐT 2025', quiz: MOET_MH_2025_QUIZ },
  { id: 'tn2025', label: 'Bộ 4 · Đề TN THPT 2025', tag: 'Bộ GD&ĐT 2025', quiz: MOET_TN_2025_QUIZ },
  { id: 'bo2324', label: 'Bộ 5 · Tuyển chọn 2023–2024', tag: 'Chuẩn 2018', quiz: MOET_2023_2024_QUIZ },
  { id: 'kntt', label: 'Bộ 6 · SGK KNTT', tag: 'Chuẩn 2018', quiz: STARTER_QUIZ_2018 }
];

/** Clean inline SVG diagram for f'(x) graph in Part II */
function DerivativeGraphSvg() {
  return (
    <div className="my-2 flex justify-center">
      <svg viewBox="0 0 360 170" className="w-full max-w-[360px] h-auto rounded-xl border border-slate-200 bg-white">
        {/* Shaded S1 above Ox */}
        <path d="M 60 105 Q 130 15 200 105 Z" fill="rgba(16, 185, 129, 0.22)" />
        {/* Shaded S2 below Ox */}
        <path d="M 200 105 Q 250 152 300 105 Z" fill="rgba(244, 63, 94, 0.20)" />
        {/* Axes */}
        <line x1="25" y1="105" x2="340" y2="105" stroke="#0f172a" strokeWidth="1.4" />
        <polygon points="340,105 332,101 332,109" fill="#0f172a" />
        <line x1="105" y1="158" x2="105" y2="14" stroke="#0f172a" strokeWidth="1.4" />
        <polygon points="105,14 101,22 109,22" fill="#0f172a" />
        {/* Curve y = f'(x) */}
        <path d="M 60 105 Q 130 15 200 105 Q 250 152 300 105" fill="none" stroke="#0284c7" strokeWidth="2.4" />
        {/* Labels */}
        <text x="332" y="120" fontSize="12" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">x</text>
        <text x="114" y="24" fontSize="12" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">y = f'(x)</text>
        <text x="95" y="119" fontSize="11" fill="#334155">O</text>
        <text x="53" y="120" fontSize="11" fill="#334155">-1</text>
        <text x="197" y="120" fontSize="11" fill="#334155">2</text>
        <text x="297" y="120" fontSize="11" fill="#334155">4</text>
        <text x="122" y="84" fontSize="12" fontWeight="bold" fill="#047857">S₁ = 5</text>
        <text x="234" y="124" fontSize="12" fontWeight="bold" fill="#be123c">S₂ = 2</text>
      </svg>
    </div>
  );
}

/** Textbook SVG illustration for official 2026 Round 1 (Mã 0101) & Round 2 (Mã 0110) Part III */
function Exam2026DiagramSvg({ type }: { type: 'tn2026_0101' | 'tn2026_0110' }) {
  if (type === 'tn2026_0110') {
    // Circle R=10 (scaled x8 => rx=80, ry=80) & Ellipse a=16, b=sqrt(48)≈6.93 (scaled x8 => rx=128, ry=55.4)
    // Intersections at x = ±8 (scaled ±64), y = 6 (scaled 48) -> center (190, 130):
    // Left inter: (126, 82), Right inter: (254, 82)
    return (
      <div className="my-2.5 flex flex-col items-center">
        <svg viewBox="0 0 380 165" className="w-full max-w-[380px] h-auto rounded-xl border border-slate-200 bg-white">
          {/* Shaded region (H) between upper circle arc and upper ellipse arc from x=-8 to x=8 */}
          <path
            d="M 126 82 A 80 80 0 0 1 254 82 A 128 55.4 0 0 0 126 82 Z"
            fill="rgba(148, 163, 184, 0.45)"
          />
          {/* Upper circle semicircle */}
          <path d="M 110 130 A 80 80 0 0 1 270 130" fill="none" stroke="#0f172a" strokeWidth="1.8" />
          {/* Upper ellipse semi-arc */}
          <path d="M 62 130 A 128 55.4 0 0 1 318 130" fill="none" stroke="#0284c7" strokeWidth="1.8" />
          {/* Coordinate Axes */}
          <line x1="28" y1="130" x2="356" y2="130" stroke="#0f172a" strokeWidth="1.3" />
          <polygon points="356,130 348,126 348,134" fill="#0f172a" />
          <line x1="190" y1="152" x2="190" y2="16" stroke="#0f172a" strokeWidth="1.3" />
          <polygon points="190,16 186,24 194,24" fill="#0f172a" />
          {/* Intersection dots */}
          <circle cx="126" cy="82" r="3" fill="#e11d48" />
          <circle cx="254" cy="82" r="3" fill="#e11d48" />
          {/* Labels */}
          <text x="348" y="122" fontSize="12" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">x</text>
          <text x="198" y="26" fontSize="12" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">y</text>
          <text x="195" y="144" fontSize="11" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">O</text>
          <text x="122" y="42" fontSize="12" fontWeight="bold" fontFamily="Georgia, serif" fill="#0f172a">(H)</text>
          <line x1="145" y1="44" x2="164" y2="62" stroke="#0f172a" strokeWidth="1" />
          <polygon points="166,64 159,61 163,57" fill="#0f172a" />
        </svg>
        <span className="text-[11px] italic text-slate-500 mt-1">
          Hình minh họa mặt phẳng (H) giới hạn bởi elip và đường tròn tâm O bán kính 10 (Mã đề 0110)
        </span>
      </div>
    );
  }

  // tn2026_0101: Half-ellipse x^2/1.5^2 + y^2/1^2 = 1 (scaled x85 => rx=127.5, ry=85) & horizontal drill line y = 0.2 (scaled 17)
  // Center (190, 130); line y = 0.2 at y = 113; intersections at x = ±1.47*85 ≈ ±124.9 => x = 65.1 and 314.9
  return (
    <div className="my-2.5 flex flex-col items-center">
      <svg viewBox="0 0 380 160" className="w-full max-w-[380px] h-auto rounded-xl border border-slate-200 bg-white">
        {/* Shaded region between upper ellipse and y = 0.2 */}
        <path
          d="M 65.1 113 A 127.5 85 0 0 1 314.9 113 Z"
          fill="rgba(148, 163, 184, 0.45)"
        />
        {/* Full upper ellipse arc */}
        <path d="M 62.5 130 A 127.5 85 0 0 1 317.5 130" fill="none" stroke="#0284c7" strokeWidth="1.9" />
        {/* Drill boundary line y = 0.2 */}
        <line x1="40" y1="113" x2="340" y2="113" stroke="#e11d48" strokeWidth="1.5" strokeDasharray="5 3" />
        {/* Axes */}
        <line x1="28" y1="130" x2="356" y2="130" stroke="#0f172a" strokeWidth="1.3" />
        <polygon points="356,130 348,126 348,134" fill="#0f172a" />
        <line x1="190" y1="150" x2="190" y2="18" stroke="#0f172a" strokeWidth="1.3" />
        <polygon points="190,18 186,26 194,26" fill="#0f172a" />
        {/* Intersection dots */}
        <circle cx="65.1" cy="113" r="3" fill="#e11d48" />
        <circle cx="314.9" cy="113" r="3" fill="#e11d48" />
        {/* Labels */}
        <text x="348" y="144" fontSize="12" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">x</text>
        <text x="198" y="28" fontSize="12" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">y</text>
        <text x="195" y="144" fontSize="11" fontStyle="italic" fontFamily="Georgia, serif" fill="#0f172a">O</text>
        <text x="305" y="106" fontSize="11" fontWeight="bold" fill="#be123c">y = 0,2</text>
        <text x="165" y="84" fontSize="11" fontWeight="bold" fill="#0f172a">Hạt cườm</text>
      </svg>
      <span className="text-[11px] italic text-slate-500 mt-1">
        Hình minh họa mặt cắt sinh khối hạt cườm elip khoan lỗ trụ bán kính 0,2 cm (Mã đề 0101)
      </span>
    </div>
  );
}

export const TabPractice2018: React.FC<TabPractice2018Props> = ({ sharedContext }) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('tn2026_l1');
  const [quiz, setQuiz] = useState<PracticeQuiz2018>(MOET_TN_2026_L1_QUIZ);
  const [levelFilter, setLevelFilter] = useState<'Tất cả' | 'Nhận biết' | 'Thông hiểu' | 'Vận dụng'>('Tất cả');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // User Answers
  const [mcAnswers, setMcAnswers] = useState<Record<string, number>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({});
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);

  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (wrapperRef.current) {
      typesetMathJax(wrapperRef.current);
    }
  }, [quiz, submitted]);

  const handleSelectPresetQuiz = (presetId: string) => {
    const found = MOET_QUIZ_BANK_2018.find(p => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(presetId);
    setQuiz(found.quiz);
    setMcAnswers({});
    setTfAnswers({});
    setShortAnswers({});
    setSubmitted(false);
    setError(null);
  };

  const handleGenerateAiQuiz = async (useCurrentContext: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const nextQuiz = await generatePracticeQuiz2018(levelFilter, useCurrentContext ? sharedContext : null);
      setSelectedPresetId('ai_custom');
      setQuiz(nextQuiz);
      setMcAnswers({});
      setTfAnswers({});
      setShortAnswers({});
      setSubmitted(false);
    } catch (err: any) {
      setError(err?.message || 'Không thể sinh bộ câu hỏi mới từ AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetQuiz = () => {
    setMcAnswers({});
    setTfAnswers({});
    setShortAnswers({});
    setSubmitted(false);
  };

  // Compute GDPT 2018 Score Breakdown
  const computeScore = () => {
    let score = 0;
    let maxScore = 0;

    // Part I: 0.25 per MC question
    quiz.part1.forEach(q => {
      maxScore += 0.25;
      if (mcAnswers[q.id] === q.correctIndex) score += 0.25;
    });

    // Part II: Official GDPT 2018 TF scale (1 right=0.1, 2=0.25, 3=0.5, 4=1.0)
    const tfScale = [0, 0.1, 0.25, 0.5, 1.0];
    quiz.part2.forEach(q => {
      maxScore += 1.0;
      let correctCnt = 0;
      q.statements.forEach(st => {
        const key = `${q.id}_${st.label}`;
        if (tfAnswers[key] === st.isTrue) correctCnt++;
      });
      score += tfScale[Math.min(4, correctCnt)];
    });

    // Part III: 0.5 per Short Answer with tolerance check
    quiz.part3.forEach(q => {
      maxScore += 0.5;
      const raw = (shortAnswers[q.id] || '').trim().replace(',', '.');
      const num = parseFloat(raw);
      const tol = q.tolerance ?? 0.05;
      if (Number.isFinite(num) && Math.abs(num - q.numericAnswer) <= tol) {
        score += 0.5;
      }
    });

    return { score, maxScore };
  };

  const { score, maxScore } = computeScore();

  return (
    <div ref={wrapperRef} className="space-y-6">
      {/* Control Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Luyện tập chuẩn cấu trúc đề thi Tốt nghiệp THPT 2018
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Đầy đủ 3 dạng thức: Phần I (Trắc nghiệm 4 lựa chọn) · Phần II (Đúng/Sai 4 ý) · Phần III (Trả lời ngắn tự động kiểm tra sai số).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {(['Tất cả', 'Nhận biết', 'Thông hiểu', 'Vận dụng'] as const).map(lv => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevelFilter(lv)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    levelFilter === lv ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Curated MOET 2023-2026 Exam Bank Selector */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="text-[11px] font-semibold text-indigo-700">
            Kho bộ đề mẫu từ Đề Bộ GD&amp;ĐT các năm gần đây (2023–2026 · Chuẩn GDPT 2018):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {MOET_QUIZ_BANK_2018.map(item => {
              const active = selectedPresetId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPresetQuiz(item.id)}
                  className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-50 border-indigo-400 text-indigo-950 shadow-2xs'
                      : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-indigo-50/40 hover:border-indigo-300'
                  }`}
                >
                  <div className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-600">
                    {item.tag}
                  </div>
                  <div className="text-xs font-bold mt-0.5 truncate">{item.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          {sharedContext ? (
            <div className="text-xs text-slate-600 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Bài vừa giải:</span>
              <span className="font-semibold text-slate-900">{sharedContext.summaryTitle}</span>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Mẹo: Giải 1 bài ở Tab 1–3 rồi bấm "Sinh câu hỏi theo bài vừa giải" để luyện tập đúng dạng vừa học.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {sharedContext && (
              <button
                type="button"
                onClick={() => handleGenerateAiQuiz(true)}
                disabled={loading}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Sinh đề theo bài vừa giải</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleGenerateAiQuiz(false)}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Sinh bộ câu hỏi tổng hợp mới (AI)</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}
      </div>

      {/* Score Banner when Submitted */}
      {submitted && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <div className="text-sm font-bold text-emerald-950">
                Kết quả làm bài:{' '}
                <span className="font-mono tabular-nums">
                  {score.toFixed(2)} / {maxScore.toFixed(2)} điểm
                </span>
              </div>
              <div className="text-xs text-emerald-800">
                Đã chấm theo thang điểm chuẩn GDPT 2018 (Phần II: 1 ý đúng = 0.1đ, 2 ý = 0.25đ, 3 ý = 0.5đ, 4 ý = 1.0đ).
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetQuiz}
            className="px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Làm lại</span>
          </button>
        </div>
      )}

      {/* PART I: TRẮC NGHIỆM 4 LỰA CHỌN */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Phần I. Câu trắc nghiệm nhiều phương án lựa chọn (A, B, C, D)
          </h3>
          <span className="text-xs text-slate-500">{quiz.part1.length} câu · 0,25đ/câu</span>
        </div>

        <div className="space-y-5">
          {quiz.part1.map((q, qIdx) => {
            const picked = mcAnswers[q.id];
            return (
              <div key={q.id} className="space-y-2.5 pb-4 border-b border-slate-100 last:border-b-0 last:pb-0">
                <div className="text-sm text-slate-900 leading-relaxed">
                  <span className="font-bold mr-1.5">Câu {qIdx + 1}.</span>
                  <span className="text-xs text-slate-500 mr-1.5">({q.level})</span>
                  <MathView inline content={q.prompt} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const letter = String.fromCharCode(65 + optIdx);
                    const isSelected = picked === optIdx;
                    const isCorrect = optIdx === q.correctIndex;
                    let cls = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';
                    if (submitted) {
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                      else if (isSelected && !isCorrect) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                    } else if (isSelected) {
                      cls = 'border-sky-600 bg-sky-50 text-sky-950 font-semibold';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() => setMcAnswers(prev => ({ ...prev, [q.id]: optIdx }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2 transition-colors cursor-pointer ${cls}`}
                      >
                        <span className="font-bold shrink-0">{letter}.</span>
                        <MathView inline content={opt} />
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                    <span className="font-bold text-emerald-700 mr-1">Lời giải:</span>
                    <MathView inline content={q.explanation} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* PART II: TRẮC NGHIỆM ĐÚNG / SAI */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Phần II. Câu trắc nghiệm Đúng / Sai (4 ý a, b, c, d)
          </h3>
          <span className="text-xs text-slate-500">{quiz.part2.length} câu · tối đa 1,0đ/câu</span>
        </div>

        <div className="space-y-5">
          {quiz.part2.map((q, qIdx) => (
            <div key={q.id} className="space-y-3">
              <div className="text-sm text-slate-900 leading-relaxed">
                <span className="font-bold mr-1.5">Câu {qIdx + 1}.</span>
                <span className="text-xs text-slate-500 mr-1.5">({q.level})</span>
                <MathView inline content={q.stem} />
              </div>

              {q.hasDerivativeGraph && <DerivativeGraphSvg />}

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {q.statements.map(st => {
                  const key = `${q.id}_${st.label}`;
                  const userVal = tfAnswers[key];
                  const isCorrect = userVal === st.isTrue;
                  return (
                    <div key={st.label} className="p-3 bg-white space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="text-xs text-slate-800 leading-relaxed flex-1">
                          <span className="font-bold mr-1.5">{st.label})</span>
                          <MathView inline content={st.text} />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {[
                            { val: true, label: 'Đúng' },
                            { val: false, label: 'Sai' }
                          ].map(btn => {
                            const selected = userVal === btn.val;
                            let cls = 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';
                            if (submitted) {
                              if (btn.val === st.isTrue) cls = 'border-emerald-500 bg-emerald-600 text-white';
                              else if (selected) cls = 'border-rose-500 bg-rose-600 text-white';
                            } else if (selected) {
                              cls = 'border-sky-600 bg-sky-600 text-white';
                            }
                            return (
                              <button
                                key={btn.label}
                                type="button"
                                disabled={submitted}
                                onClick={() => setTfAnswers(prev => ({ ...prev, [key]: btn.val }))}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${cls}`}
                              >
                                {btn.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {submitted && (
                        <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-2 flex items-start gap-1.5">
                          {isCorrect ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <span className="font-bold mr-1">Đáp án: {st.isTrue ? 'Đúng' : 'Sai'}.</span>
                            <MathView inline content={st.explanation} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PART III: TRẢ LỜI NGẮN */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Phần III. Câu trắc nghiệm Trả lời ngắn (Tự động chấm sai số)
          </h3>
          <span className="text-xs text-slate-500">{quiz.part3.length} câu · 0,5đ/câu</span>
        </div>

        <div className="space-y-4">
          {quiz.part3.map((q, qIdx) => {
            const rawVal = shortAnswers[q.id] || '';
            const numVal = parseFloat(rawVal.trim().replace(',', '.'));
            const tol = q.tolerance ?? 0.05;
            const isRight = Number.isFinite(numVal) && Math.abs(numVal - q.numericAnswer) <= tol;

            return (
              <div key={q.id} className="space-y-2.5 pb-4 border-b border-slate-100 last:border-b-0 last:pb-0">
                <div className="text-sm text-slate-900 leading-relaxed">
                  <span className="font-bold mr-1.5">Câu {qIdx + 1}.</span>
                  <span className="text-xs text-slate-500 mr-1.5">({q.level})</span>
                  <MathView inline content={q.prompt} />
                </div>

                {q.diagramType && <Exam2026DiagramSvg type={q.diagramType} />}

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <input
                    type="text"
                    disabled={submitted}
                    value={rawVal}
                    onChange={e => setShortAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder={q.roundingHint || 'Nhập đáp số (dùng dấu chấm hoặc dấu phẩy)'}
                    className={`w-full sm:w-64 px-3.5 py-2 rounded-xl border text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                      submitted
                        ? isRight
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                          : 'border-rose-400 bg-rose-50 text-rose-900'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  />
                  <span className="text-xs text-slate-500">{q.roundingHint}</span>
                </div>

                {submitted && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      {isRight ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span className="text-emerald-700">Chính xác! Đáp số chuẩn: {q.numericAnswer}</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-rose-600" />
                          <span className="text-rose-700">Chưa chính xác (sai số cho phép ±{tol}). Đáp số chuẩn: {q.numericAnswer}</span>
                        </>
                      )}
                    </div>
                    <MathView content={q.explanation} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Submit Action */}
      {!submitted && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setSubmitted(true)}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs cursor-pointer transition-colors"
          >
            Nộp bài &amp; Chấm điểm tự động
          </button>
        </div>
      )}
    </div>
  );
};

export default TabPractice2018;
