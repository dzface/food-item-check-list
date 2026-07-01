/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Info, 
  Printer, 
  Save, 
  RotateCcw, 
  ChevronRight, 
  History, 
  BookOpen, 
  ClipboardCheck, 
  Trash2, 
  ExternalLink,
  Plus,
  Search,
  FileText,
  Calendar,
  User,
  Building2,
  Check,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// ============================================================================
// 1. DATA DEFINITIONS & TYPES
// ============================================================================

interface PreQuestions {
  isFoodContact: boolean;     // 식품 접촉 부자재인가? (Yes/No)
  isImported: boolean;        // 자재를 수입하여 용해, 사출, 성형, 프레스 등을 거쳤는가 No (No = 수입 부자재)
  isDirectPackaging: boolean; // 식품 제조 가공업체 등으로 납품되어 포장 용기로 사용되는 품목인가? (Yes/No)
}

interface ChecklistDef {
  id: string;
  num: number;
  category: 'labeling' | 'equipment' | 'import';
  categoryLabel: string;
  title: string;
  basis: string;
  link: string;
  tooltip: string;
  autoNAIf?: (pre: PreQuestions) => boolean;
  naReason?: string;
}

const Q1_DETAIL: ChecklistDef = {
  id: 'q1',
  num: 0,
  category: 'equipment',
  categoryLabel: '자재 기본 속성 분류',
  title: '식품 접촉 부자재인가? (Yes > 식품 용기, 기구 / No > 모든 체크리스트 제외하기)',
  basis: '식품위생법 제2조(정의)',
  link: 'https://www.law.go.kr/법령/식품위생법',
  tooltip: '식품위생법 제2조(정의)에 따르면 "기구"란 식품 또는 식품첨가물에 직접 닿는 기계·기구 또는 그 밖의 물건을 말합니다. 이에 해당하는 경우 식품 용기, 기구 체크리스트가 적용되며, 그렇지 않은 비접촉 자재는 모든 점검 의무에서 제외됩니다.'
};

const Q2_DETAIL: ChecklistDef = {
  id: 'q2',
  num: 0,
  category: 'import',
  categoryLabel: '자재 기본 속성 분류',
  title: '자재를 수입하여 용해, 사출, 성형, 프레스 등을 거쳤는가? (No > 수입 부자재)',
  basis: '대외무역관리규정 제85조, 제86조',
  link: 'https://www.law.go.kr/행정규칙/대외무역관리규정/(2024-43,20240308)',
  tooltip: '대외무역관리규정 제85조 및 제86조에 따라, 수입 원자재(레진 등)를 조달해 국내에서 용해, 사출, 성형, 프레스 등 실질적 변형을 동반하는 2차 가공 공정을 거친 경우, 완제품 수입 자재가 아닌 국내 가공재로 인정되어 수입 관련 확인사항 체크리스트에서 자동으로 제외됩니다.'
};

const CHECKLIST_ITEMS: ChecklistDef[] = [
  // 1단계: 자재 한글표시사항 (식품 등의 표시·광고에 관한 법률)
  {
    id: 'item_1',
    num: 1,
    category: 'labeling',
    categoryLabel: '자재 한글표시사항',
    title: '최소판매단위로 한글표시사항이 부착되어 있는가?',
    basis: '식품 등의 표시ㆍ광고에 관한 법률 시행규칙 [별표1] 식품등의 일부 표시사항 4. 나.기구 또는 용기ㆍ포장',
    link: 'https://www.law.go.kr/법령별표서식/(식품 등의 표시ㆍ광고에 관한 법률 시행규칙,20260101,별표1)',
    tooltip: '기구 또는 용기ㆍ포장은 소비자가 원료나 성분 등을 쉽게 확인할 수 있도록 최소 판매 단위별로 한글표시사항을 부착하여야 합니다.'
  },
  {
    id: 'item_2',
    num: 2,
    category: 'labeling',
    categoryLabel: '자재 한글표시사항',
    title: '표시사항에 자재명이 명시되어 있는가?',
    basis: '식품 등의 표시ㆍ광고에 관한 법률 시행규칙 [별표1] 식품등의 일부 표시사항 4. 나.기구 또는 용기ㆍ포장',
    link: 'https://www.law.go.kr/법령별표서식/(식품 등의 표시ㆍ광고에 관한 법률 시행규칙,20260101,별표1)',
    tooltip: '공급되는 부자재의 명칭이 표시사항 스티커나 인쇄면에 명확히 기록되어 있는지 점검합니다.'
  },
  {
    id: 'item_3',
    num: 3,
    category: 'labeling',
    categoryLabel: '자재 한글표시사항',
    title: '표시사항에 재질이 명시되어 있는가?',
    basis: '식품 등의 표시ㆍ광고에 관한 법률 시행규칙 [별표1] 식품등의 일부 표시사항 4. 나.기구 또는 용기ㆍ포장',
    link: 'https://www.law.go.kr/법령별표서식/(식품 등의 표시ㆍ광고에 관한 법률 시행규칙,20260101,별표1)',
    tooltip: '식품과 직접 접촉하는 부위의 재질(예: PE, PP, PET 등)이 올바르게 표시되었는지 확인합니다.'
  },
  {
    id: 'item_4',
    num: 4,
    category: 'labeling',
    categoryLabel: '자재 한글표시사항',
    title: '표시사항에 규격이 명시되어 있는가?',
    basis: '식품 등의 표시ㆍ광고에 관한 법률 시행규칙 [별표1] 식품등의 일부 표시사항 4. 나.기구 또는 용기ㆍ포장',
    link: 'https://www.law.go.kr/법령별표서식/(식품 등의 표시ㆍ광고에 관한 법률 시행규칙,20260101,별표1)',
    tooltip: '부자재의 규격(크기, 두께, 용량 등)이 한글표시사항에 올바르게 기입되어 있는지 점검합니다.'
  },
  {
    id: 'item_5',
    num: 5,
    category: 'labeling',
    categoryLabel: '자재 한글표시사항',
    title: '표시사항에 업체명 및 소재지가 명시되어 있는가?',
    basis: '식품 등의 표시ㆍ광고에 관한 법률 시행규칙 [별표1] 식품등의 일부 표시사항 4. 나.기구 또는 용기ㆍ포장',
    link: 'https://www.law.go.kr/법령별표서식/(식품 등의 표시ㆍ광고에 관한 법률 시행규칙,20260101,별표1)',
    tooltip: '제조업소명과 주소(수입제품인 경우 수입업소명과 주소)가 정확하게 기재되어 있는지 대조합니다.'
  },
  {
    id: 'item_6',
    num: 6,
    category: 'labeling',
    categoryLabel: '자재 한글표시사항',
    title: '표시사항에 식품용 문구 또는 도안이 명시되어 있는가? (다만, 식품제조가공업ㆍ즉석판매제조가공업ㆍ식품첨가물제조업체로 납품되어 제품의 포장 용기로 사용되어지는 품목은 제외한다.)',
    basis: '식품 등의 표시기준 4. 3) 가)',
    link: 'https://www.law.go.kr/법령/식품등의표시ㆍ광고에관한법률시행규칙',
    tooltip: '식품용 기구임을 나타내는 "식품용" 문구 또는 식품용 기구 도안이 바르게 인쇄되었는지 점검합니다. 식품제조가공업체에 벌크 등으로 직접 납품되어 포장 용기로써 소진되는 전용 자재는 제외 조항을 적용하여 면제됩니다.',
    autoNAIf: (pre) => pre.isDirectPackaging === true,
    naReason: '식품제조가공업체 등으로 직접 납품되는 포장 용기 자재이므로 법적 식품용 문구/도안 의무 면제 대상에 해당함'
  },
  // 2단계: 식품용 기구에 대한 확인사항
  {
    id: 'item_7',
    num: 7,
    category: 'equipment',
    categoryLabel: '식품용 기구 확인사항',
    title: '식품 용기로 적합한 소재인가?',
    basis: '기구 및 용기 포장공전 Ⅴ. 재질별 규격',
    link: 'https://various.foodsafetykorea.go.kr/fsd/#/ext/Document/CP',
    tooltip: '식품과 접촉하는 내부 플라스틱, 고무, 금속재 등이 기구 및 용기포장 공전의 규격을 만족하고, 안전한 원료 소재인지 시험성적서나 CoA를 통해 재질별 정밀규격을 충족하는지 평가합니다.'
  },
  // 3단계: 수입 자재에 대한 확인사항 (수입식품안전관리 특별법)
  {
    id: 'item_8',
    num: 8,
    category: 'import',
    categoryLabel: '수입 자재 확인사항',
    title: '수입신고필증(면장)과 수입신고 확인서가 확인된 자재인가?',
    basis: '수입식품안전관리 특별법 시행규칙 제27조(수입식품등의 수입신고)',
    link: 'https://www.law.go.kr/법령/수입식품안전관리특별법시행규칙',
    tooltip: '통관 시 발급된 수입신고필증 및 한국 식약처에서 발행한 수입식품등의 신고확인서 서류 일체가 구비되어 있는지 점검합니다.',
    autoNAIf: (pre) => !pre.isImported,
    naReason: '국내 생산·가공 자재이므로 수입신고 확인서 검토 대상이 아닙니다.'
  },
  {
    id: 'item_9',
    num: 9,
    category: 'import',
    categoryLabel: '수입 자재 확인사항',
    title: '수입식품등 검사결과 또는 CoA 또는 최근 6개월 이내 자가품질검사 성적서가 있는가?',
    basis: '식품위생법 시행규칙 [별표17] 식품접객업영업자 등의 준수사항(제57조 관련)',
    link: 'https://www.law.go.kr/법령별표서식/(식품위생법 시행규칙,20260301,별표17)',
    tooltip: '수입 정밀검사 결과 혹은 해외 제조사 검증 CoA(Certificate of Analysis), 또는 6개월 이내의 공인 자가품질검사 결과가 있는지 확인하여 안전성을 확보합니다.',
    autoNAIf: (pre) => !pre.isImported,
    naReason: '국내 생산·가공 자재이므로 수입 자가품질검사 성적서 검토가 면제됩니다.'
  }
];

interface SavedRecord {
  id: string;
  title: string;
  date: string;
  inspector: string;
  supplier: string;
  submaterialName: string;
  preQuestions: PreQuestions;
  scores: Record<string, 'PASS' | 'FAIL' | 'NA' | null>;
  memos: Record<string, string>;
  resultStatus: 'SUITABLE' | 'UNSUITABLE' | 'IN_PROGRESS';
  progressPercent: number;
}

export default function App() {
  // ============================================================================
  // 2. STATE MANAGEMENT
  // ============================================================================
  
  // Tab State
  const [activeTab, setActiveTab] = useState<'checklist' | 'records' | 'regulations'>('checklist');

  // Metadata State
  const [submaterialName, setSubmaterialName] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [inspectionDate, setInspectionDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Pre-questions (Reactivity Engine)
  const [preQuestions, setPreQuestions] = useState<PreQuestions>({
    isFoodContact: true,
    isImported: true,       // Default: imported sub-material as-is (melting/molding: No)
    isDirectPackaging: false
  });

  // Checklist Scoring State
  const [scores, setScores] = useState<Record<string, 'PASS' | 'FAIL' | 'NA' | null>>({});
  // Memo Notes State
  const [memos, setMemos] = useState<Record<string, string>>({});

  // History List
  const [savedRecords, setSavedRecords] = useState<SavedRecord[]>([]);
  const [loadedRecordId, setLoadedRecordId] = useState<string | null>(null);

  // Search in records
  const [searchQuery, setSearchQuery] = useState('');

  // Info modal detail item
  const [detailItem, setDetailItem] = useState<ChecklistDef | null>(null);

  // Custom Toast State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // ============================================================================
  // 3. INITIALIZATION & REACTIVE CALCULATIONS
  // ============================================================================

  // Load saved records from localStorage
  useEffect(() => {
    const localData = localStorage.getItem('submaterial_checklist_history');
    if (localData) {
      try {
        setSavedRecords(JSON.parse(localData));
      } catch (e) {
        console.error('Failed to parse history logs', e);
      }
    }
  }, []);

  // Show dynamic toast
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Determine actual items and their computed scores
  // If a pre-question triggers auto-NA, override the score to 'NA'
  const computedItemsWithScores = useMemo(() => {
    return CHECKLIST_ITEMS.map(item => {
      const isAutoNA = item.autoNAIf ? item.autoNAIf(preQuestions) : false;
      const userScore = scores[item.id];
      const effectiveScore = isAutoNA ? 'NA' : (userScore || null);

      return {
        ...item,
        isAutoNA,
        effectiveScore,
        memo: memos[item.id] || ''
      };
    });
  }, [preQuestions, scores, memos]);

  // Overall check logic
  const suitabilityAnalysis = useMemo(() => {
    // If not food contact at all, it's categorized differently
    if (!preQuestions.isFoodContact) {
      return {
        status: 'SUITABLE' as const,
        progressPercent: 100,
        totalActive: 0,
        passedCount: 0,
        failedCount: 0,
        unfilledCount: 0,
        failedItems: [],
        summaryText: '식품 비접촉 자재로 본 식품용 기구 체크리스트 평가 제외 대상입니다. (일반 자재 구매 규격 검토 권장)'
      };
    }

    const activeItems = computedItemsWithScores.filter(item => !item.isAutoNA);
    const totalActive = activeItems.length;

    const passedCount = activeItems.filter(item => item.effectiveScore === 'PASS').length;
    const failedCount = activeItems.filter(item => item.effectiveScore === 'FAIL').length;
    const unfilledCount = activeItems.filter(item => item.effectiveScore === null).length;

    const progressPercent = totalActive > 0 ? Math.round(((totalActive - unfilledCount) / totalActive) * 100) : 100;
    const failedItems = activeItems.filter(item => item.effectiveScore === 'FAIL');

    let status: 'SUITABLE' | 'UNSUITABLE' | 'IN_PROGRESS' = 'IN_PROGRESS';
    if (failedCount > 0) {
      status = 'UNSUITABLE';
    } else if (unfilledCount === 0) {
      status = 'SUITABLE';
    }

    return {
      status,
      progressPercent,
      totalActive,
      passedCount,
      failedCount,
      unfilledCount,
      failedItems,
      summaryText: status === 'SUITABLE' 
        ? '점검 결과 모든 기준을 완벽하게 만족하여 구매 및 원료 사용에 적합합니다.' 
        : status === 'UNSUITABLE' 
        ? `부적합 항목(${failedCount}건)이 검출되어 구매에 부적합합니다. 기준 보완 및 성적서 보완 요청이 필요합니다.`
        : `점검이 진행 중입니다. (${totalActive - unfilledCount} / ${totalActive} 항목 완료)`
    };
  }, [preQuestions.isFoodContact, computedItemsWithScores]);

  // Handle score change
  const handleScoreChange = (itemId: string, value: 'PASS' | 'FAIL' | 'NA') => {
    setScores(prev => ({
      ...prev,
      [itemId]: value
    }));
  };

  // Handle memo change
  const handleMemoChange = (itemId: string, val: string) => {
    setMemos(prev => ({
      ...prev,
      [itemId]: val
    }));
  };

  // Reset Checklist
  const handleReset = () => {
    setScores({});
    setMemos({});
    setSubmaterialName('');
    setSupplierName('');
    setInspectorName('');
    setPreQuestions({
      isFoodContact: true,
      isImported: true,
      isDirectPackaging: false
    });
    setLoadedRecordId(null);
    showToast('체크리스트가 초기화되었습니다.', 'info');
  };

  // Save checklist to LocalStorage
  const handleSave = () => {
    if (!submaterialName.trim()) {
      showToast('자재명을 입력해야 보고서를 저장할 수 있습니다.', 'error');
      return;
    }

    const currentTitle = submaterialName + ' 적합성 평가';
    const newRecord: SavedRecord = {
      id: loadedRecordId || 'rec_' + Date.now(),
      title: currentTitle,
      date: inspectionDate,
      inspector: inspectorName || '미지정',
      supplier: supplierName || '미지정',
      submaterialName,
      preQuestions,
      scores,
      memos,
      resultStatus: suitabilityAnalysis.status,
      progressPercent: suitabilityAnalysis.progressPercent
    };

    let updatedList: SavedRecord[] = [];
    if (loadedRecordId) {
      // Edit existing
      updatedList = savedRecords.map(rec => rec.id === loadedRecordId ? newRecord : rec);
      showToast('평가 이력이 성공적으로 수정 저장되었습니다.', 'success');
    } else {
      // Add new
      updatedList = [newRecord, ...savedRecords];
      setLoadedRecordId(newRecord.id);
      showToast('새로운 평가 이력이 저장되었습니다.', 'success');
    }

    setSavedRecords(updatedList);
    localStorage.setItem('submaterial_checklist_history', JSON.stringify(updatedList));
  };

  // Load Record from list
  const handleLoadRecord = (rec: SavedRecord) => {
    setLoadedRecordId(rec.id);
    setSubmaterialName(rec.submaterialName);
    setSupplierName(rec.supplier);
    setInspectorName(rec.inspector);
    setInspectionDate(rec.date);
    setPreQuestions(rec.preQuestions);
    setScores(rec.scores);
    setMemos(rec.memos);
    setActiveTab('checklist');
    showToast(`'${rec.submaterialName}' 점검 이력을 불러왔습니다.`, 'success');
  };

  // Delete Record
  const handleDeleteRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('정말 이 평가 기록을 삭제하시겠습니까?')) return;

    const filtered = savedRecords.filter(rec => rec.id !== id);
    setSavedRecords(filtered);
    localStorage.setItem('submaterial_checklist_history', JSON.stringify(filtered));

    if (loadedRecordId === id) {
      handleReset();
    }
    showToast('이력이 삭제되었습니다.', 'info');
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Filtered Records List
  const filteredRecords = useMemo(() => {
    if (!searchQuery.trim()) return savedRecords;
    const q = searchQuery.toLowerCase();
    return savedRecords.filter(rec => 
      rec.submaterialName.toLowerCase().includes(q) || 
      rec.supplier.toLowerCase().includes(q) || 
      rec.inspector.toLowerCase().includes(q)
    );
  }, [savedRecords, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 font-sans flex flex-col selection:bg-indigo-100 selection:text-indigo-950">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl shadow-xl flex items-center space-x-2 text-sm font-semibold border text-white ${
              toast.type === 'success' ? 'bg-emerald-600 border-emerald-500' : 
              toast.type === 'error' ? 'bg-rose-600 border-rose-500' : 'bg-slate-900 border-slate-800'
            }`}
            id="toast-notification"
          >
            {toast.type === 'success' && <CheckCircle className="w-4 h-4 text-emerald-100" />}
            {toast.type === 'error' && <XCircle className="w-4 h-4 text-rose-100" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-slate-100" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global CSS for Printing optimization */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          header, nav, footer, .no-print, button, input, select, textarea {
            display: none !important;
          }
          .print-container {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
            background: transparent !important;
          }
          .print-title {
            text-align: center;
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 20px;
          }
          .print-meta-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
            border: 1px solid #cbd5e1;
            padding: 15px;
            border-radius: 6px;
            margin-bottom: 20px;
          }
          .print-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          .print-table th, .print-table td {
            border: 1px solid #94a3b8 !important;
            padding: 8px 12px !important;
            text-align: left;
            font-size: 11px !important;
          }
          .print-table th {
            background-color: #f1f5f9 !important;
          }
          .print-badge {
            display: inline-block;
            border-radius: 4px;
            padding: 2px 8px;
            font-weight: bold;
            font-size: 11px;
            border: 1px solid;
          }
          .print-badge-suitable {
            background-color: #f0fdf4 !important;
            color: #166534 !important;
            border-color: #bbf7d0 !important;
          }
          .print-badge-unsuitable {
            background-color: #fef2f2 !important;
            color: #991b1b !important;
            border-color: #fecaca !important;
          }
          .print-badge-pending {
            background-color: #fffbeb !important;
            color: #92400e !important;
            border-color: #fef3c7 !important;
          }
          .print-only {
            display: block !important;
          }
        }
        .print-only {
          display: none;
        }
      `}</style>

      {/* ============================================================================
          4. HEADER SECTION
          ============================================================================ */}
      <header className="no-print bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Logo and Brand */}
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-tr from-slate-900 to-indigo-950 text-white p-2.5 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-900/10">
                <ClipboardCheck className="w-5.5 h-5.5" />
              </div>
              <div>
                <h1 className="text-[15px] sm:text-base font-bold text-slate-900 tracking-tight flex items-center font-display">
                  부자재 적합 체크리스트
                  <span className="ml-2 text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-100/60">
                    식품용 기구 및 용기·포장
                  </span>
                </h1>
                <p className="text-[10px] text-slate-400 font-mono tracking-wide font-medium">Food Sub-materials Purchase Compliance System</p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="flex space-x-1 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/60">
              <button
                onClick={() => setActiveTab('checklist')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                  activeTab === 'checklist'
                    ? 'bg-white text-indigo-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
                id="tab-btn-checklist"
              >
                <ClipboardCheck className="w-4 h-4 text-indigo-600" />
                <span>체크리스트 작성</span>
              </button>
              <button
                onClick={() => setActiveTab('records')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                  activeTab === 'records'
                    ? 'bg-white text-indigo-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
                id="tab-btn-records"
              >
                <History className="w-4 h-4 text-indigo-600" />
                <span>평가 이력 관리</span>
                {savedRecords.length > 0 && (
                  <span className="bg-indigo-600 text-white text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold font-mono">
                    {savedRecords.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('regulations')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                  activeTab === 'regulations'
                    ? 'bg-white text-indigo-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
                id="tab-btn-regulations"
              >
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <span>관련 법령 정보</span>
              </button>
            </nav>

          </div>
        </div>
      </header>

      {/* ============================================================================
          5. MAIN BODY LAYOUT
          ============================================================================ */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* TAB 1: CHECKLIST ENGINE */}
        {activeTab === 'checklist' && (
          <div className="space-y-6">
            
            {/* 5-1. Interactive Routing / Pre-Questions Panel */}
            <div className="no-print bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900"></div>
              
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-bold text-slate-900 flex items-center space-x-2 font-display">
                  <span className="w-1.5 h-4 bg-indigo-600 rounded-sm"></span>
                  <span>1단계. 자재 특성 질문 (적용 규제 자동 필터링)</span>
                </h2>
                <div className="text-[11px] text-slate-400 font-medium font-sans">자재 속성에 맞춰 체크리스트가 동적으로 최적화됩니다.</div>
              </div>

              {/* Pre-Questions Card Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                
                {/* Q1: 식품 접촉 여부 */}
                <div className="bg-slate-50/50 rounded-xl p-4.5 border border-slate-200/75 hover:border-slate-300/80 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <h3 className="text-[13px] font-bold text-slate-900 tracking-tight">식품 접촉 부자재인가?</h3>
                      <button 
                        onClick={() => setDetailItem(Q1_DETAIL)}
                        className="text-slate-400 hover:text-indigo-600 transition p-0.5 cursor-pointer"
                        title="법령 근거 보기"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed font-sans">
                      음식물과 직접 맞닿는 용기, 포장재, 도구 등 식약처 규제 대상 식품 용기/기구 여부입니다.
                    </p>
                    <div className="mt-3 text-[10px] text-indigo-700 font-bold bg-indigo-50/50 border border-indigo-100/60 rounded-md px-2.5 py-1.5 flex items-center space-x-1 font-sans">
                      <span>식품위생법 2조(정의)</span>
                      <a 
                        href="https://www.law.go.kr/법령/식품위생법" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:underline flex items-center space-x-0.5"
                      >
                        <ExternalLink className="w-2.5 h-2.5 inline text-indigo-500" />
                      </a>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => setPreQuestions(prev => ({ ...prev, isFoodContact: true }))}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                        preQuestions.isFoodContact 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/10' 
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                      id="pre-q1-yes"
                    >
                      예 (식품 용기, 기구)
                    </button>
                    <button
                      onClick={() => setPreQuestions(prev => ({ ...prev, isFoodContact: false }))}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                        !preQuestions.isFoodContact 
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/10' 
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                      id="pre-q1-no"
                    >
                      아니오 (모든 체크리스트 제외)
                    </button>
                  </div>
                </div>

                {/* Q2: 수입 자재 여부 */}
                <div className="bg-slate-50/50 rounded-xl p-4.5 border border-slate-200/75 hover:border-slate-300/80 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <h3 className="text-[13px] font-bold text-slate-900 tracking-tight">자재를 수입하여 용해, 사출, 성형, 프레스 등을 거쳤는가?</h3>
                      <button 
                        onClick={() => setDetailItem(Q2_DETAIL)}
                        className="text-slate-400 hover:text-indigo-600 transition p-0.5 cursor-pointer"
                        title="법령 근거 보기"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed font-sans">
                      수입 후 원료를 가져와 국내에서 성형 및 가공 공정을 직접 했다면 수입 관련 체크리스트가 면제됩니다.
                    </p>
                    <div className="mt-3 text-[10px] text-indigo-700 font-bold bg-indigo-50/50 border border-indigo-100/60 rounded-md px-2.5 py-1.5 flex items-center space-x-1 font-sans">
                      <span>대외무역관리규정 제85조, 제86조</span>
                      <a 
                        href="https://www.law.go.kr/행정규칙/대외무역관리규정/(2024-43,20240308)" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:underline flex items-center space-x-0.5"
                      >
                        <ExternalLink className="w-2.5 h-2.5 inline text-indigo-500" />
                      </a>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => setPreQuestions(prev => ({ ...prev, isImported: false }))}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                        !preQuestions.isImported 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/10' 
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                      id="pre-q2-yes"
                    >
                      예 (국내 가공·생산 부자재)
                    </button>
                    <button
                      onClick={() => setPreQuestions(prev => ({ ...prev, isImported: true }))}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                        preQuestions.isImported 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/10' 
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                      id="pre-q2-no"
                    >
                      아니오 (수입 완제 부자재)
                    </button>
                  </div>
                </div>

                {/* Q3: 포장 전용 납품 여부 */}
                <div className="bg-slate-50/50 rounded-xl p-4.5 border border-slate-200/75 hover:border-slate-300/80 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <h3 className="text-[13px] font-bold text-slate-900 tracking-tight">식품제조 포장용 납품 자재인가?</h3>
                      <button 
                        onClick={() => setDetailItem(CHECKLIST_ITEMS.find(item => item.id === 'item_6') || null)}
                        className="text-slate-400 hover:text-indigo-600 transition p-0.5 cursor-pointer"
                        title="법령 근거 보기"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed font-sans">
                      제조가공업 납품 후 벌크 충진되는 파우치, 전용 포장용기 등 도안 표시가 예외적으로 간소화되는 품목입니다.
                    </p>
                    <div className="mt-3 text-[10px] text-indigo-700 font-bold bg-indigo-50/50 border border-indigo-100/60 rounded-md px-2.5 py-1.5 flex items-center space-x-1 font-sans">
                      <span>식품 등의 표시기준 4. 3) 가)</span>
                      <a 
                        href="https://www.law.go.kr/법령/식품등의표시ㆍ광고에관한법률시행규칙" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:underline flex items-center space-x-0.5"
                      >
                        <ExternalLink className="w-2.5 h-2.5 inline text-indigo-500" />
                      </a>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => setPreQuestions(prev => ({ ...prev, isDirectPackaging: true }))}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                        preQuestions.isDirectPackaging 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/10' 
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                      id="pre-q3-yes"
                    >
                      예 (제조업체 납품용)
                    </button>
                    <button
                      onClick={() => setPreQuestions(prev => ({ ...prev, isDirectPackaging: false }))}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border ${
                        !preQuestions.isDirectPackaging 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/10' 
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                      id="pre-q3-no"
                    >
                      아니오 (일반판매 / 완제품 기구)
                    </button>
                  </div>
                </div>

              </div>

              {/* Warning box if not food contact */}
              {!preQuestions.isFoodContact && (
                <div className="mt-5 p-4 bg-amber-50/60 border border-amber-200/80 rounded-xl flex items-start space-x-3 text-amber-900 font-sans">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <h4 className="text-[13px] font-bold">식품 비접촉 자재 안내사항</h4>
                    <p className="text-[11px] mt-1 leading-relaxed text-amber-800">
                      선택하신 자재는 식품에 직접 닿지 않는 외포장박스 또는 비접촉 설비 부품 등입니다. 
                      이 경우 식품위생법상의 "기구 또는 용기·포장" 표시 기준 및 정밀수입신고 의무대상에서 제외되어 자유로운 구매가 가능합니다. 
                      아래 점검 항목은 편의상 조회만 가능하며 최종 결과는 항상 <strong>"적합 (비규제 대상)"</strong>으로 판정됩니다.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Split layout: Checklist Form vs Sticky Live Results Dashboard */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Checklist Metadata & Checklist Rows (8 cols) */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* 5-2. Basic Sub-material Information Card */}
                <div className="no-print bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
                  <h2 className="text-[15px] font-bold text-slate-900 mb-4 flex items-center space-x-2 font-display">
                    <span className="w-1.5 h-4 bg-indigo-600 rounded-sm"></span>
                    <span>2단계. 자재 및 구매 검토 기본 정보</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 flex items-center space-x-1 font-sans">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>검토 대상 자재명 (필수)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="예: 500ml 친환경 PET 용기"
                        value={submaterialName}
                        onChange={(e) => setSubmaterialName(e.target.value)}
                        className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-600 transition-all bg-slate-50/50 focus:bg-white font-medium"
                        id="input-submaterial-name"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 flex items-center space-x-1 font-sans">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>자재 공급사명</span>
                      </label>
                      <input
                        type="text"
                        placeholder="예: (주)한팩 패키징"
                        value={supplierName}
                        onChange={(e) => setSupplierName(e.target.value)}
                        className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-600 transition-all bg-slate-50/50 focus:bg-white font-medium"
                        id="input-supplier-name"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 flex items-center space-x-1 font-sans">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>검토 담당자명</span>
                      </label>
                      <input
                        type="text"
                        placeholder="예: 구매팀 OOO 전임 "
                        value={inspectorName}
                        onChange={(e) => setInspectorName(e.target.value)}
                        className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-600 transition-all bg-slate-50/50 focus:bg-white font-medium"
                        id="input-inspector-name"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 flex items-center space-x-1 font-sans">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>검토 예정일자</span>
                      </label>
                      <input
                        type="date"
                        value={inspectionDate}
                        onChange={(e) => setInspectionDate(e.target.value)}
                        className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-600 transition-all bg-slate-50/50 focus:bg-white font-medium"
                        id="input-inspection-date"
                      />
                    </div>
                  </div>
                </div>

                {/* 5-3. Main Checklist Sheet Table */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                  
                  {/* Table Header Section */}
                  <div className="no-print bg-slate-50/50 px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
                    <h2 className="text-[15px] font-bold text-slate-900 flex items-center space-x-2 font-display">
                      <span className="w-1.5 h-4 bg-indigo-600 rounded-sm"></span>
                      <span>3단계. 세부 준격성 검사 표</span>
                    </h2>
                    <span className="text-[11px] font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded-full border border-slate-200/60 font-mono">
                      총 {suitabilityAnalysis.totalActive}개 점검 대상
                    </span>
                  </div>

                  {/* Checklist Table Rows */}
                  <div className="divide-y divide-slate-100">
                    {computedItemsWithScores.map((item, index) => {
                      const isRowNA = item.isAutoNA;
                      
                      return (
                        <div 
                          key={item.id} 
                          className={`p-6 transition-all duration-150 ${
                            isRowNA 
                              ? 'bg-slate-50/50 select-none opacity-60' 
                              : 'bg-white hover:bg-slate-50/20'
                          }`}
                          id={`row-${item.id}`}
                        >
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            
                            {/* Checkbox text with annotation button */}
                            <div className="flex-1 space-y-1.5">
                              <div className="flex items-center space-x-2">
                                <span className="text-[10px] font-bold bg-indigo-50/50 text-indigo-700 px-2 py-0.5 rounded-sm border border-indigo-100/50">
                                  {item.categoryLabel}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono font-bold">No. {item.num}</span>
                                {isRowNA && (
                                  <span className="text-[9px] font-bold bg-slate-200/70 text-slate-600 px-2 py-0.5 rounded-full">
                                    면제 항목 (N/A)
                                  </span>
                                )}
                              </div>
                              
                              <div className="flex items-start space-x-2">
                                <h3 className={`text-sm font-bold leading-relaxed ${isRowNA ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                                  {item.title}
                                </h3>
                                <button
                                  onClick={() => setDetailItem(item)}
                                  className="text-slate-400 hover:text-indigo-600 transition flex-shrink-0 mt-1 cursor-pointer p-0.5"
                                  title="상세 근거 법률 및 가이드라인 설명"
                                  id={`btn-info-${item.id}`}
                                >
                                  <Info className="w-4 h-4" />
                                </button>
                              </div>

                              {/* Legal description brief */}
                              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                                확인근거: <span className="text-slate-600 font-bold">{item.basis}</span>
                              </p>

                              {/* Auto N/A note */}
                              {isRowNA && item.naReason && (
                                <div className="text-[11px] font-semibold text-slate-500 bg-slate-100/80 rounded-md p-2 border border-slate-200 inline-block mt-2">
                                  ℹ️ {item.naReason}
                                </div>
                              )}
                            </div>

                            {/* Scoring Buttons (Pass, Fail, N/A) */}
                            <div className="flex-shrink-0 flex items-center space-x-1 no-print self-end md:self-start">
                              <button
                                disabled={isRowNA || !preQuestions.isFoodContact}
                                onClick={() => handleScoreChange(item.id, 'PASS')}
                                className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all border cursor-pointer flex items-center space-x-1.5 ${
                                  item.effectiveScore === 'PASS'
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/10'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed'
                                }`}
                                id={`btn-pass-${item.id}`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>적합 (Pass)</span>
                              </button>

                              <button
                                disabled={isRowNA || !preQuestions.isFoodContact}
                                onClick={() => handleScoreChange(item.id, 'FAIL')}
                                className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all border cursor-pointer flex items-center space-x-1.5 ${
                                  item.effectiveScore === 'FAIL'
                                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/10'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed'
                                }`}
                                id={`btn-fail-${item.id}`}
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>부적합 (Fail)</span>
                              </button>

                              <button
                                disabled={isRowNA || !preQuestions.isFoodContact}
                                onClick={() => handleScoreChange(item.id, 'NA')}
                                className={`px-3 py-2 text-xs font-bold rounded-lg transition-all border cursor-pointer ${
                                  item.effectiveScore === 'NA'
                                    ? 'bg-slate-600 text-white border-slate-600 shadow-sm'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed'
                                }`}
                                id={`btn-na-${item.id}`}
                              >
                                <span>해당없음 (N/A)</span>
                              </button>
                            </div>

                          </div>

                          {/* Dynamic memo field (unfolded when not auto NA) */}
                          {!isRowNA && preQuestions.isFoodContact && (
                            <div className="no-print mt-3.5">
                              <textarea
                                value={item.memo}
                                onChange={(e) => handleMemoChange(item.id, e.target.value)}
                                placeholder="특이사항 및 실물 대조 증빙 번호 등을 자유롭게 기재하십시오."
                                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-600 transition-all font-semibold placeholder-slate-400"
                                rows={1}
                                style={{ resize: 'vertical' }}
                                id={`input-memo-${item.id}`}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                </div>

              </div>
              <div className="lg:col-span-4 sticky top-24 space-y-6 no-print">
                
                {/* Visual Status Widget */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs relative overflow-hidden">
                  
                  {/* Visual dynamic banner */}
                  <div className={`h-1.5 absolute top-0 left-0 right-0 ${
                    suitabilityAnalysis.status === 'SUITABLE' ? 'bg-emerald-500' : 
                    suitabilityAnalysis.status === 'UNSUITABLE' ? 'bg-rose-500' : 'bg-amber-500'
                  }`} />

                  <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">최종 적합성 판정 결과</h2>

                  {/* Status Badge */}
                  <div className="mt-4 flex items-center justify-center py-6 bg-slate-50/50 rounded-2xl border border-slate-200/60">
                    <div className="text-center">
                      {suitabilityAnalysis.status === 'SUITABLE' ? (
                        <div className="flex flex-col items-center">
                          <CheckCircle className="w-14 h-14 text-emerald-600 stroke-[1.5]" />
                          <span className="text-base font-extrabold text-emerald-950 mt-2 font-display">최종 구매 적합</span>
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full font-bold mt-1.5 border border-emerald-100">
                            모든 법적 기준 충족
                          </span>
                        </div>
                      ) : suitabilityAnalysis.status === 'UNSUITABLE' ? (
                        <div className="flex flex-col items-center">
                          <XCircle className="w-14 h-14 text-rose-600 stroke-[1.5]" />
                          <span className="text-base font-extrabold text-rose-950 mt-2 font-display">최종 구매 부적합</span>
                          <span className="text-[10px] bg-rose-50 text-rose-700 px-3 py-1 rounded-full font-bold mt-1.5 border border-rose-100">
                            부적합 사항 개선 필요
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center">
                          <AlertTriangle className="w-14 h-14 text-amber-500 stroke-[1.5] animate-pulse" />
                          <span className="text-base font-extrabold text-amber-950 mt-2 font-display">검사 진행 중</span>
                          <span className="text-[10px] bg-amber-50 text-amber-700 px-3 py-1 rounded-full font-bold mt-1.5 border border-amber-100">
                            {suitabilityAnalysis.progressPercent}% 진행됨
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Summary Text description */}
                  <p className="mt-4 text-[11px] font-semibold leading-relaxed text-slate-600 bg-slate-50/50 p-3.5 rounded-xl border border-slate-200/40 text-center font-sans">
                    {suitabilityAnalysis.summaryText}
                  </p>

                  {/* Progress Indicators */}
                  <div className="mt-6 space-y-3.5">
                    
                    {/* Progress Bar */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1 font-sans">
                        <span className="text-slate-500">점검 진척율</span>
                        <span className="text-slate-900 font-mono font-bold">{suitabilityAnalysis.progressPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/40">
                        <div 
                          className="bg-indigo-600 h-full transition-all duration-300"
                          style={{ width: `${suitabilityAnalysis.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Counters */}
                    <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-100">
                      <div className="bg-emerald-50/50 border border-emerald-100/60 rounded-lg p-2">
                        <div className="text-[10px] text-emerald-700 font-bold">적합</div>
                        <div className="text-sm font-extrabold text-emerald-950 font-mono mt-0.5">{suitabilityAnalysis.passedCount}</div>
                      </div>
                      <div className="bg-rose-50/50 border border-rose-100/60 rounded-lg p-2">
                        <div className="text-[10px] text-rose-700 font-bold">부적합</div>
                        <div className="text-sm font-extrabold text-rose-950 font-mono mt-0.5">{suitabilityAnalysis.failedCount}</div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200/60 rounded-lg p-2">
                        <div className="text-[10px] text-slate-500 font-bold">미완료</div>
                        <div className="text-sm font-extrabold text-slate-800 font-mono mt-0.5">{suitabilityAnalysis.unfilledCount}</div>
                      </div>
                    </div>

                    {/* Unsuitable items overview helper */}
                    {suitabilityAnalysis.failedItems.length > 0 && (
                      <div className="bg-rose-50/60 border border-rose-100/60 rounded-xl p-4 mt-2">
                        <div className="text-[11px] font-bold text-rose-900 flex items-center space-x-1.5 mb-2 font-sans">
                          <AlertCircle className="w-4 h-4 text-rose-600" />
                          <span>개선 필요 항목 ({suitabilityAnalysis.failedItems.length}건)</span>
                        </div>
                        <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                          {suitabilityAnalysis.failedItems.map(item => (
                            <li key={item.id} className="text-[11px] text-rose-800 leading-relaxed list-disc list-inside">
                              <strong>No.{item.num}</strong>: {item.title.substring(0, 24)}...
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  </div>

                  {/* Actions Area */}
                  <div className="mt-6 pt-5 border-t border-slate-100 space-y-2">
                    
                    <button
                      onClick={handleSave}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl text-xs transition shadow-lg shadow-indigo-600/15 flex items-center justify-center space-x-2 cursor-pointer"
                      id="btn-save-evaluation"
                    >
                      <Save className="w-4 h-4" />
                      <span>{loadedRecordId ? '평가 기록 수정 저장' : '새로운 평가 기록 저장'}</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={handlePrint}
                        className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-2.5 px-3 rounded-xl text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer"
                        id="btn-print-report"
                      >
                        <Printer className="w-4 h-4" />
                        <span>보고서 인쇄</span>
                      </button>
                      <button
                        onClick={handleReset}
                        className="bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 font-bold py-2.5 px-3 rounded-xl text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer"
                        id="btn-reset"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>전체 초기화</span>
                      </button>
                    </div>

                  </div>

                </div>



              </div>

            </div>

          </div>
        )}

        {/* TAB 2: HISTORICAL DATABASE RECORDS */}
        {activeTab === 'records' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            
            {/* Title and Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2 font-display">
                  <History className="w-5 h-5 text-indigo-600" />
                  <span>적합성 평가 이력 보관함</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">로컬 스토리지에 기밀 보관된 이전 부자재 승인 기록을 실시간 검색하고 보정할 수 있습니다.</p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="자재명, 공급업체, 검사원 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-600 bg-slate-50 transition-all focus:bg-white font-semibold"
                />
              </div>
            </div>

            {/* Records List Table */}
            {filteredRecords.length === 0 ? (
              <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
                  <ClipboardCheck className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 font-display">저장된 평가 이력이 없습니다</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                  {searchQuery ? '검색 필터와 일치하는 기록이 없습니다. 검색어를 다시 확인하십시오.' : '신규 자재를 체크리스트에서 평가한 후 "보고서 저장하기" 버튼을 클릭하면 이곳에 자동 누적 기록됩니다.'}
                </p>
                {!searchQuery && (
                  <button
                    onClick={() => setActiveTab('checklist')}
                    className="mt-4 inline-flex items-center space-x-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>첫 체크리스트 작성하기</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 text-[11px] font-bold uppercase tracking-wider bg-slate-50/50">
                      <th className="py-3.5 px-4 rounded-l-xl">검토일자</th>
                      <th className="py-3.5 px-4">자재명</th>
                      <th className="py-3.5 px-4">공급업체</th>
                      <th className="py-3.5 px-4">검토담당자</th>
                      <th className="py-3.5 px-4 text-center">진척도</th>
                      <th className="py-3.5 px-4 text-center">판정 결과</th>
                      <th className="py-3.5 px-4 rounded-r-xl text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                    {filteredRecords.map((rec) => (
                      <tr 
                        key={rec.id}
                        onClick={() => handleLoadRecord(rec)}
                        className="hover:bg-slate-50/70 transition cursor-pointer group"
                      >
                        <td className="py-4 px-4 text-slate-400 font-mono">{rec.date}</td>
                        <td className="py-4 px-4 font-bold text-slate-900 max-w-xs truncate">{rec.submaterialName}</td>
                        <td className="py-4 px-4 text-slate-600 max-w-xs truncate">{rec.supplier}</td>
                        <td className="py-4 px-4 text-slate-500">{rec.inspector}</td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex items-center justify-center space-x-2">
                            <div className="w-12 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-indigo-600 h-full" 
                                style={{ width: `${rec.progressPercent}%` }}
                              />
                            </div>
                            <span className="font-mono text-[10px] text-slate-500">{rec.progressPercent}%</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          {rec.resultStatus === 'SUITABLE' ? (
                            <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-full font-bold">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                              <span>구매 적합</span>
                            </span>
                          ) : rec.resultStatus === 'UNSUITABLE' ? (
                            <span className="inline-flex items-center space-x-1 bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded-full font-bold">
                              <span className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                              <span>구매 부적합</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-1 rounded-full font-bold">
                              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                              <span>작성 중</span>
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end space-x-1.5">
                            <button
                              onClick={() => handleLoadRecord(rec)}
                              className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition"
                              title="기록 불러오기 및 수정"
                            >
                              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                            </button>
                            <button
                              onClick={(e) => handleDeleteRecord(rec.id, e)}
                              className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition"
                              title="삭제"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        )}

        {/* TAB 3: REGULATORY GENERAL STUDY COMPANION */}
        {activeTab === 'regulations' && (
          <div className="space-y-6">
            
            {/* Title and header */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2 mb-1 font-display">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                <span>식품용 기구 및 용기·포장 법령 가이드북</span>
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed max-w-3xl">
                부자재를 설계하고 구매 및 원료 검수할 때 참고해야 하는 주요 대한민국 법률 조항 및 규격 체계 요약입니다. 
                법령명을 누르면 대한민국 법제처 국가법령정보센터의 원문 페이지로 실시간 연결됩니다.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Box 1: 식품위생법 */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    <span>식품위생법 (기구 정의 및 준수사항)</span>
                  </h3>
                  <a 
                    href="https://www.law.go.kr/법령/식품위생법" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center space-x-0.5"
                  >
                    <span>원문보기</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                  <div>
                    <strong className="text-slate-800">제2조 (정의):</strong>
                    <p className="mt-0.5 text-slate-500">
                      "기구"란 식품 또는 식품첨가물에 직접 닿는 기계·기구 또는 그 밖의 물건을 말하며, 
                      농업과 수산업에서 식품을 채취하는 데 쓰는 칼, 그물 등은 해당하지 않습니다.
                    </p>
                  </div>
                  <div>
                    <strong className="text-slate-800">제8조 (유독기구 등의 판매·사용 금지):</strong>
                    <p className="mt-0.5 text-slate-500">
                      유독·유해 물질이 함유되거나 묻어 있어 인체의 건강을 해칠 우려가 있는 기구 또는 
                      용기·포장은 판매, 수입, 제조, 사용하지 못하도록 엄격히 제한하고 있습니다.
                    </p>
                  </div>
                </div>
              </div>

              {/* Box 2: 식품등의 표시 광고에 관한 법률 */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    <span>식품 표시광고법 (한글 표시 규정)</span>
                  </h3>
                  <a 
                    href="https://www.law.go.kr/법령/식품등의표시ㆍ광고에관한법률시행규칙" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center space-x-0.5"
                  >
                    <span>원문보기</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                  <div>
                    <strong className="text-slate-800">기구 및 용기표장 필수 표시항목:</strong>
                    <p className="mt-0.5 text-slate-500">
                      소비자의 알 권리 보장 및 안전을 위하여 자재의 제품명, 재질명, 규격, 영업소의 명칭(업체명) 및 소재지, 
                      그리고 무엇보다 <strong>"식품용"</strong>이라는 문구 또는 정해진 기구 도안을 명기할 의무가 부과됩니다.
                    </p>
                  </div>
                  <div>
                    <strong className="text-slate-800">면제 대상 규정:</strong>
                    <p className="mt-0.5 text-slate-500">
                      가공업체로 정식 납품하여 자체 제조에 사용하는 전용 충진 포장백, 파우치 필름 등은 
                      소비자 오인 우려가 없으므로 법적으로 일부 문구 표시가 간소화 또는 생략될 수 있습니다.
                    </p>
                  </div>
                </div>
              </div>

              {/* Box 3: 수입식품안전관리 특별법 */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    <span>수입식품안전관리 특별법 (정식 통관)</span>
                  </h3>
                  <a 
                    href="https://www.law.go.kr/법령/수입식품안전관리특별법시행규칙" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center space-x-0.5"
                  >
                    <span>원문보기</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                  <div>
                    <strong className="text-slate-800">제20조 (수입신고의 의무):</strong>
                    <p className="mt-0.5 text-slate-500">
                      해외에서 수입하는 모든 식품용 기구 및 용기·포장은 통관 전 지방식품의약품안전청장에게 반드시 수입신고를 하여야 하며, 
                      부적합 제품은 통관 보류, 반송 또는 폐기 처리됩니다.
                    </p>
                  </div>
                  <div>
                    <strong className="text-slate-800">용도 외 사용 엄금:</strong>
                    <p className="mt-0.5 text-slate-500">
                      정식 유통 및 판매를 목표로 수입신고 확인서를 교부받은 정규 자재만이 국내 완제품 생산에 투입되어야 하며, 
                      샘플 목적의 무신고 자재의 일반 무단 활용은 형사처벌 대상입니다.
                    </p>
                  </div>
                </div>
              </div>

              {/* Box 4: 대외무역관리규정 */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    <span>대외무역관리규정 (가공 및 원산지)</span>
                  </h3>
                  <a 
                    href="https://www.law.go.kr/행정규칙/대외무역관리규정/(2024-43,20240308)" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center space-x-0.5"
                  >
                    <span>원문보기</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="space-y-3 text-xs leading-relaxed text-slate-600">
                  <div>
                    <strong className="text-slate-800">제85조 및 제86조 (원산지 및 가공공정):</strong>
                    <p className="mt-0.5 text-slate-500">
                      해외에서 사출 원료(레진 등)를 단순 조달하여 국내에서 성형 및 용해를 직접 수행하였다면, 
                      이는 완제품 수입 자재의 기준이 아닌 "국내 생산 가공재"로 보아 관세 및 무역신고 요건이 달리 적용됩니다.
                    </p>
                  </div>
                  <div>
                    <strong className="text-slate-800">구매 적합성 점검 의무:</strong>
                    <p className="mt-0.5 text-slate-500">
                      따라서, 단순 수입 후 통관 서류를 제출받아야 하는 완제품 사양인지, 
                      레진 원료 적합성을 보고 국내 프레스 공정을 추적해야 하는 자재인지를 초기 파악하는 것이 법적 첫 단추입니다.
                    </p>
                  </div>
                </div>
              </div>

            </div>

          </div>
        )}

      </main>

      {/* ============================================================================
          6. PRINT REPORT PRESENTATION (HIDDEN BY DEFAULT - ONLY EXPOSED ON WINDOW.PRINT)
          ============================================================================ */}
      <section className="print-only print-container p-8" id="section-print-report">
        
        {/* Title */}
        <div className="print-title">식품용 기구 및 용기·포장 부자재 적합성 검토 보고서</div>
        
        {/* Metadata section */}
        <div className="print-meta-grid">
          <div>
            <span className="font-bold">검토 대상 자재명:</span> {submaterialName || '(미지정)'}
          </div>
          <div>
            <span className="font-bold">자재 공급업체:</span> {supplierName || '(미지정)'}
          </div>
          <div>
            <span className="font-bold">검수 검토일자:</span> {inspectionDate}
          </div>
          <div>
            <span className="font-bold">품질 검토담당자:</span> {inspectorName || '(미지정)'}
          </div>
        </div>

        {/* Dynamic Route Condition Status info */}
        <div className="border border-slate-300 rounded-md p-4 bg-slate-50 text-xs mb-6 space-y-1">
          <div className="font-bold text-sm text-slate-900 border-b pb-1 mb-2">1단계. 자재 기본 속성 분류 결과</div>
          <div>• <strong>식품 접촉 부자재 해당 여부:</strong> {preQuestions.isFoodContact ? '식품 접촉용 기구/용기' : '비접촉 일반 자재'}</div>
          <div>• <strong>국내 제조/가공 여부 (용해, 사출, 프레스):</strong> {!preQuestions.isImported ? '예 (국내 생산·가공 자재)' : '아니오 (수입 완제 부자재)'}</div>
          <div>• <strong>식품 제조업체 납품 전용 여부:</strong> {preQuestions.isDirectPackaging ? '예 (식품 제조용 전용 자재)' : '아니오 (일반 유통/판매용)'}</div>
        </div>

        {/* Dynamic Summary Status bar */}
        <div className="border border-slate-300 rounded-md p-4 text-center mb-6">
          <span className="text-xs font-bold text-slate-500 block uppercase tracking-wider">최종 종합 판정 결과</span>
          {suitabilityAnalysis.status === 'SUITABLE' ? (
            <div className="text-lg font-black text-emerald-700 mt-1">
              [ 🟢 구매 적격 적합 (SUITABLE) ]
            </div>
          ) : suitabilityAnalysis.status === 'UNSUITABLE' ? (
            <div className="text-lg font-black text-rose-700 mt-1">
              [ 🔴 구매 불가 부적합 (UNSUITABLE) ]
            </div>
          ) : (
            <div className="text-lg font-black text-amber-700 mt-1">
              [ 🟡 작성 미완료 - 검사 대기 중 ]
            </div>
          )}
          <p className="text-xs text-slate-600 mt-2 font-semibold">
            {suitabilityAnalysis.summaryText}
          </p>
        </div>

        {/* Checklist Rows Table */}
        <table className="print-table">
          <thead>
            <tr>
              <th style={{ width: '6%' }}>번호</th>
              <th style={{ width: '22%' }}>분류</th>
              <th style={{ width: '40%' }}>점검 항목</th>
              <th style={{ width: '12%' }}>판정 결과</th>
              <th style={{ width: '20%' }}>확인 근거 법령 및 비고</th>
            </tr>
          </thead>
          <tbody>
            {computedItemsWithScores.map((item) => (
              <tr key={item.id}>
                <td style={{ textAlign: 'center' }} className="font-mono">{item.num}</td>
                <td><strong>{item.categoryLabel}</strong></td>
                <td>
                  <div>{item.title}</div>
                  {item.isAutoNA && item.naReason && (
                    <div style={{ fontSize: '10px', color: '#64748b', marginTop: '3px' }}>
                      (이유: {item.naReason})
                    </div>
                  )}
                </td>
                <td style={{ textAlign: 'center' }}>
                  {item.effectiveScore === 'PASS' ? (
                    <span className="print-badge print-badge-suitable">적합</span>
                  ) : item.effectiveScore === 'FAIL' ? (
                    <span className="print-badge print-badge-unsuitable">부적합</span>
                  ) : (
                    <span className="print-badge">해당없음</span>
                  )}
                </td>
                <td style={{ fontSize: '10px' }}>
                  <div>{item.basis}</div>
                  {item.memo && (
                    <div style={{ marginTop: '5px', borderTop: '1px dashed #cbd5e1', paddingTop: '3px', fontWeight: 'bold' }}>
                      메모: {item.memo}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Signature Line */}
        <div className="mt-16 flex justify-end">
          <div className="text-center space-y-12">
            <div className="text-xs font-bold text-slate-500">보고서 작성 확인 및 원료 입고 승인 서명</div>
            <div className="flex items-center space-x-12">
              <div className="text-xs text-slate-800">
                작성 일자: <span className="font-bold underline">{inspectionDate}</span>
              </div>
              <div className="text-xs text-slate-800">
                품질 부서장 / 검토원 성명: ________________ (서명/인)
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* ============================================================================
          7. INLINE LEGAL BASES INFO MODAL DRAWER
          ============================================================================ */}
      <AnimatePresence>
        {detailItem && (
          <div className="no-print fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200"
              id="legal-basis-modal"
            >
              
              {/* Header */}
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <BookOpen className="w-5 h-5 text-indigo-400" />
                  <span className="text-sm font-bold tracking-tight">확인 근거 법령 및 해설 가이드</span>
                </div>
                <button 
                  onClick={() => setDetailItem(null)}
                  className="text-slate-400 hover:text-white transition text-lg font-black cursor-pointer"
                  id="close-modal-btn"
                >
                  &times;
                </button>
              </div>

              {/* Body Content */}
              <div className="p-6 space-y-4">
                
                <div>
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50/70 px-2.5 py-1 rounded-md border border-indigo-100/50">
                    No. {detailItem.num} - {detailItem.categoryLabel}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-2">{detailItem.title}</h3>
                </div>

                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2">
                  <div className="text-xs font-bold text-slate-700">📜 관련 법령 기준 및 조항명</div>
                  <div className="text-xs text-slate-900 font-bold bg-white px-3 py-2 rounded-lg border border-slate-200">
                    {detailItem.basis}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-700">💡 세부 점검 가이드 및 안내</div>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {detailItem.tooltip}
                  </p>
                </div>

                {detailItem.autoNAIf && (
                  <div className="bg-slate-100 rounded-lg p-3 text-[11px] font-semibold text-slate-600 border border-slate-200">
                    💡 <strong>예외 및 면제 특이사항:</strong> {detailItem.naReason}
                  </div>
                )}

              </div>

              {/* Footer Button Actions */}
              <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-between">
                <a
                  href={detailItem.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center space-x-1 cursor-pointer"
                  id="link-go-law"
                >
                  <span>대한민국 국가법령 원문 확인</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setDetailItem(null)}
                  className="bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer"
                >
                  닫기
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================================
          8. FOOTER SECTION
          ============================================================================ */}
      <footer className="no-print bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <div>© 2026 dzface031@gmail.com </div>
        </div>
      </footer>

    </div>
  );
}
