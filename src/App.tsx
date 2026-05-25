import React, { useCallback, useEffect, useState } from "react";
import { BLOCKS, SCALES } from "./data/questions";
import { motion, AnimatePresence } from "motion/react";
import { 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle2, 
  ClipboardList, 
  Settings, 
  ShieldAlert, 
  ArrowRight,
  BarChart3,
  RotateCcw,
  AlertTriangle,
  HelpCircle,
  Shield,
  Award,
  Sparkles,
  BookOpen,
  Clock,
  FileCheck,
  Building,
  Activity,
  FileText,
  BadgeAlert,
  Info,
  Trash2,
  FileDown
} from "lucide-react";

// --- Helpers ---

/**
 * Renders a string containing **bold** and *italic* markdown markers as inline JSX.
 * Used so that dynamically-generated report text with markdown syntax is rendered
 * visually instead of showing raw asterisks.
 */
function renderMarkdown(text: string) {
  // Split on **bold** and *italic* tokens (bold must be checked first)
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

// --- Types ---
type Responses = Record<number, string | number>;

interface DiagnosticRecord {
  id: string;
  clientName: string;
  date: string;
  responses: Responses;
}

// --- Components ---
function ProgressBar({ progress }: { progress: number }) {
  return (
    <div className="w-full bg-[#e5e5dc] h-2 rounded-full overflow-hidden mb-8">
      <motion.div 
        className="h-full bg-natural-accent"
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

const STORAGE_KEY = "DIAGNOSTICO_JAVE_HUB_RESPONSES";
const DETAILS_KEY = "DIAGNOSTICO_JAVE_HUB_DETAIL_MAP";

// PDF export uses window.print() (native browser — fully vectorial, zero dependencies)

export default function App() {
  const [activeBlockIndex, setActiveBlockIndex] = useState(0);
  const [responses, setResponses] = useState<Responses>({});
  const [isFinalized, setIsFinalized] = useState(false);

  // Unified Multi-Client History States
  const [history, setHistory] = useState<DiagnosticRecord[]>([]);
  const [currentRecordId, setCurrentRecordId] = useState<string | null>(null);
  const [activeClientName, setActiveClientName] = useState<string>("");
  const [clientNameInput, setClientNameInput] = useState<string>("");
  const [isNameModalOpen, setIsNameModalOpen] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  // Controls whether the user has passed the welcome/landing screen this session.
  // Resets on page reload intentionally — welcome screen only shows on first visit
  // or when returning without a finalized diagnostic.
  const [isStarted, setIsStarted] = useState<boolean>(false);
  // Controls which view is active after finalizing: 'report' = diagnostic, 'plan' = action roadmap
  const [activeView, setActiveView] = useState<'report' | 'plan'>('report');
  // Interactive checklist state for the plan view — keyed by `${recordId}-${phaseIdx}-${itemIdx}`
  const [planCheckedItems, setPlanCheckedItems] = useState<Record<string, boolean>>({});
  const togglePlanItem = (key: string) =>
    setPlanCheckedItems(prev => ({ ...prev, [key]: !prev[key] }));

  // Helper to compile detailed map of responses with classification rules
  const buildDetailMap = useCallback((currentResponses: Responses) => {
    const list: any[] = [];
    BLOCKS.forEach(block => {
      block.subsections.forEach(sub => {
        sub.questions.forEach(q => {
          const val = currentResponses[q.id];
          let classification = "";
          let badgeType = "qualitative";
          if (q.type === 'scale') {
            const numVal = Number(val);
            if (numVal === 1 || numVal === 2) {
              classification = "Debilidad Crítica / Freno del piloto";
              badgeType = "red";
            } else if (numVal === 3) {
              classification = "Elemento en Progreso / Riesgo Moderado";
              badgeType = "yellow";
            } else if (numVal === 4 || numVal === 5) {
              classification = "Fortaleza Consolidada / Impulsor del piloto";
              badgeType = "green";
            } else {
              classification = "Pendiente de respuesta";
              badgeType = "pending";
            }
          } else {
            classification = "Respuesta Cualitativa";
            badgeType = "qualitative";
          }
          list.push({
            id: q.id,
            text: q.text,
            block: block.id,
            blockTitle: block.title,
            subblock: sub.id,
            subblockTitle: sub.title,
            type: q.type,
            responseValue: val !== undefined ? val : null,
            classification,
            badgeType
          });
        });
      });
    });
    return list;
  }, []);

  // Synchronized Storage System
  useEffect(() => {
    // 1. History loading
    const savedHistory = localStorage.getItem("DIAGNOSTICO_JAVE_HUB_HISTORY");
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Error loading history", e);
      }
    }

    // 2. Draft or loaded active responses
    const savedResponses = localStorage.getItem(STORAGE_KEY);
    if (savedResponses) {
      try {
        setResponses(JSON.parse(savedResponses));
      } catch (e) {
        console.error("Error loading responses", e);
      }
    }

    // 3. Status flags
    const savedActiveId = localStorage.getItem("DIAGNOSTICO_JAVE_HUB_CURRENT_ID");
    if (savedActiveId && savedActiveId !== "draft") {
      setCurrentRecordId(savedActiveId);
    }
    
    const savedClientName = localStorage.getItem("DIAGNOSTICO_JAVE_HUB_ACTIVE_NAME");
    if (savedClientName) {
      setActiveClientName(savedClientName);
    }

    const savedFinalized = localStorage.getItem("DIAGNOSTICO_JAVE_HUB_FINALIZED") === "true";
    setIsFinalized(savedFinalized);
  }, []);

  // Persistence hooks to write updates
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
    const details = buildDetailMap(responses);
    localStorage.setItem(DETAILS_KEY, JSON.stringify(details));
  }, [responses, buildDetailMap]);

  useEffect(() => {
    localStorage.setItem("DIAGNOSTICO_JAVE_HUB_FINALIZED", String(isFinalized));
    localStorage.setItem("DIAGNOSTICO_JAVE_HUB_CURRENT_ID", currentRecordId || "draft");
    localStorage.setItem("DIAGNOSTICO_JAVE_HUB_ACTIVE_NAME", activeClientName);
  }, [isFinalized, currentRecordId, activeClientName]);

  const saveHistory = (newHistory: DiagnosticRecord[]) => {
    setHistory(newHistory);
    localStorage.setItem("DIAGNOSTICO_JAVE_HUB_HISTORY", JSON.stringify(newHistory));
  };

  const handleResponse = (questionId: number, value: string | number) => {
    setResponses(prev => ({ ...prev, [questionId]: value }));
  };

  const calculateProgress = useCallback(() => {
    const totalQuestions = BLOCKS.reduce((acc, block) => 
      acc + block.subsections.reduce((sAcc, sub) => sAcc + sub.questions.length, 0), 0
    );
    const answeredQuestions = Object.keys(responses).filter(id => {
      const val = responses[Number(id)];
      return val !== undefined && val !== "";
    }).length;
    return Math.round((answeredQuestions / totalQuestions) * 100);
  }, [responses]);

  const activeBlock = BLOCKS[activeBlockIndex];
  const progress = calculateProgress();

  // Multi-Diagnostic Actions
  const startNewDiagnostic = () => {
    if (Object.keys(responses).length > 0) {
      if (!confirm("¿Deseas iniciar un nuevo diagnóstico? El borrador actual se guardará en el historial si lo finalizas primero. Si inicias uno nuevo sin finalizar, perderás las respuestas actuales.")) {
        return;
      }
    }
    setResponses({});
    setActiveBlockIndex(0);
    setIsFinalized(false);
    setIsStarted(true); // skip welcome screen — user already knows the tool
    setActiveView('report');
    setCurrentRecordId(null);
    setActiveClientName("");
    setClientNameInput("");
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadDiagnosticFromHistory = (item: DiagnosticRecord) => {
    setResponses(item.responses);
    setCurrentRecordId(item.id);
    setActiveClientName(item.clientName);
    setIsFinalized(true);
    setActiveView('report'); // always land on report when loading from history
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteFromHistory = (id: string, name: string) => {
    if (confirm(`¿Está seguro de que desea eliminar el diagnóstico "${name}" del historial? Esta operación no se puede deshacer.`)) {
      const updatedHistory = history.filter(r => r.id !== id);
      saveHistory(updatedHistory);
      
      if (currentRecordId === id) {
        setResponses({});
        setCurrentRecordId(null);
        setActiveClientName("");
        setIsFinalized(false);
        setActiveView('report');
      }
    }
  };

  const resetAll = () => {
    if (confirm("¿Estás seguro de que deseas reiniciar el diagnóstico actual? Se borrarán de forma irreversible todas las respuestas del borrador en pantalla.")) {
      setResponses({});
      setIsFinalized(false);
      setActiveBlockIndex(0);
      setCurrentRecordId(null);
      setActiveClientName("");
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFinalizeClick = () => {
    if (currentRecordId) {
      setClientNameInput(activeClientName);
    } else {
      const defaultName = history.length === 0 
        ? "Diagnóstico 1" 
        : `Diagnóstico ${history.length + 1}`;
      setClientNameInput(defaultName);
    }
    setIsNameModalOpen(true);
  };

  const confirmAndSaveDiagnostic = () => {
    const finalName = clientNameInput.trim() || (history.length === 0 ? "Diagnóstico 1" : `Diagnóstico ${history.length + 1}`);
    let updatedHistory = [...history];
    const recordId = currentRecordId || Date.now().toString();

    const record: DiagnosticRecord = {
      id: recordId,
      clientName: finalName,
      date: new Date().toLocaleDateString('es-CO', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      responses: { ...responses }
    };

    if (currentRecordId) {
      updatedHistory = updatedHistory.map(r => r.id === currentRecordId ? record : r);
    } else {
      updatedHistory.unshift(record);
    }

    saveHistory(updatedHistory);
    setCurrentRecordId(recordId);
    setActiveClientName(finalName);
    setIsNameModalOpen(false);
    setIsFinalized(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const downloadPDFReport = async () => {
    setIsDownloading(true);
    const originalTitle = document.title;
    try {
      // Establecer dinámicamente el título del documento para que actúe como nombre de archivo por defecto al guardar en PDF
      const cleanName = (activeClientName || "Foco_Hub")
        .trim()
        .replace(/[^a-zA-Z0-9 -]/g, "")
        .replace(/\s+/g, "_");
      document.title = `Diagnostico_IA_${cleanName}`;
      
      // Ejecutar la impresión nativa del navegador (100% vectorial, excelente tipografía y paginación)
      window.print();
    } catch (err) {
      console.error("Error al abrir diálogo de impresión:", err);
      alert("Hubo un error al intentar abrir el diálogo de impresión de su navegador.");
    } finally {
      // Restaurar el título original de la página para la pestaña del navegador
      document.title = originalTitle;
      setIsDownloading(false);
    }
  };

  const getResults = () => {
    // Compile scale question classifications first (only for Blocks B and C to separate them from Barreras)
    const strengths: any[] = [];
    const weaknesses: any[] = [];
    const moderation: any[] = [];

    BLOCKS.forEach(block => {
      // We skip BARRERAS from general strengths/weaknesses listing to keep the standard radiography focused on blocks B and C
      if (block.id === 'BARRERAS') return;
      block.subsections.forEach(sub => {
        sub.questions.forEach(q => {
          if (q.type === 'scale') {
            const valStr = responses[q.id];
            if (valStr !== undefined && valStr !== "") {
              const v = Number(valStr);
              const item = { id: q.id, text: q.text, val: v, subTitle: sub.title, blockTitle: block.title };
              if (v === 4 || v === 5) {
                strengths.push(item);
              } else if (v === 1 || v === 2) {
                weaknesses.push(item);
              } else if (v === 3) {
                moderation.push(item);
              }
            }
          }
        });
      });
    });

    // Block B closed scale questions (13 in total): 1,2,3, 5,6,7,8, 10,11,12, 14,15,16
    const blockBIds = [1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 14, 15, 16];
    // Block C closed scale questions (12 in total): 18,19,20, 22,23,24, 26,27,28, 30,31,32
    const blockCIds = [18, 19, 20, 22, 23, 24, 26, 27, 28, 30, 31, 32];

    const sumB = blockBIds.reduce((acc, id) => acc + (Number(responses[id]) || 0), 0);
    const sumC = blockCIds.reduce((acc, id) => acc + (Number(responses[id]) || 0), 0);

    // Calculated averages (using total count as requested: 13 for B, 12 for C)
    const avgX = sumB / 13;
    const avgY = sumC / 12;

    const threshold = 3.5;
    let quadrantName = "";
    let quadrantColor = "";
    let quadrantBg = "";
    let quadrantBorder = "";

    if (avgX < threshold && avgY < threshold) {
      quadrantName = "No Hacer Piloto";
      quadrantColor = "text-rose-900 bg-rose-50 border-rose-300";
      quadrantBg = "bg-rose-50/70";
      quadrantBorder = "border-rose-200";
    } else if (avgX < threshold && avgY >= threshold) {
      // B bajo / C alto → infra ready, team needs training
      quadrantName = "Piloto Acotado + Formación";
      quadrantColor = "text-blue-950 bg-blue-50 border-blue-300";
      quadrantBg = "bg-blue-50/70";
      quadrantBorder = "border-blue-200";
    } else if (avgX >= threshold && avgY < threshold) {
      // B alto / C bajo → team ready, infra blocks it
      quadrantName = "Piloto Condicionado";
      quadrantColor = "text-amber-950 bg-amber-50 border-amber-300";
      quadrantBg = "bg-amber-50/70";
      quadrantBorder = "border-amber-200";
    } else {
      quadrantName = "Piloto Estándar Ampliado";
      quadrantColor = "text-emerald-950 bg-emerald-50 border-emerald-300";
      quadrantBg = "bg-emerald-50/70";
      quadrantBorder = "border-emerald-200";
    }

    // --- Dynamic synthesis of DIAGNOSIS based on exact strengths & weaknesses ---
    let diagnosisSummary = "";
    
    // Baseline introduction per quadrant
    if (avgX < threshold && avgY < threshold) {
      diagnosisSummary = `El análisis integrado sitúa a su unidad en una etapa de madurez inicial (**No Hacer Piloto**). Se presenta una capacidad instalada incipiente combinada con infraestructura básica; el promedio de Capacidad Humana es ${avgX.toFixed(2)} e Infraestructura técnica es ${avgY.toFixed(2)}.`;
    } else if (avgX < threshold && avgY >= threshold) {
      diagnosisSummary = `Se dispone de un ecosistema técnico y plataformas consolidadas (**Piloto Acotado + Formación**), con un promedio de ${avgY.toFixed(2)} en infraestructura técnica; pero se evidencia un déficit crítico en la disponibilidad de tiempo o expertise del equipo ejecutor, cuyo promedio de capacidad y recursos es ${avgX.toFixed(2)}.`;
    } else if (avgX >= threshold && avgY < threshold) {
      diagnosisSummary = `El equipo humano y gestores cuentan con excelente disposición e iniciativa (**Piloto Condicionado**), logrando un promedio de capacidad humana de ${avgX.toFixed(2)}; sin embargo, se enfrentan a deficiencias importantes en infraestructura, condiciones técnicas de soporte o ausencia de lineamientos institucionales claros sobre el uso de IA, promediando ${avgY.toFixed(2)}.`;
    } else {
      diagnosisSummary = `Escenario de preparación óptimo y de madurez avanzada (**Piloto Estándar Ampliado**). Se cuenta con un equipo humano competitivo (promedio ${avgX.toFixed(2)}) articulado en un entorno de plataformas robustas listas para la implementación técnica y su posterior despliegue (promedio ${avgY.toFixed(2)}).`;
    }

    // Append dynamic strengths to the diagnosis
    if (strengths.length > 0) {
      // Sort strengths to showcase the strongest ones (value 5, then 4)
      const sortedStrengths = [...strengths].sort((a, b) => b.val - a.val);
      const mainStrength = sortedStrengths[0];
      const secondStrength = sortedStrengths[1];
      
      diagnosisSummary += ` Para su caso específico, el avance se ve fuertemente impulsado por fortalezas clave como: **"${mainStrength.text}"** (calificación de ${mainStrength.val}/5 en la sección de *${mainStrength.subTitle}*)`;
      if (secondStrength) {
        diagnosisSummary += ` y **"${secondStrength.text}"** (calificación de ${secondStrength.val}/5 en la sección de *${secondStrength.subTitle}*).`;
      } else {
        diagnosisSummary += `.`;
      }
    } else {
      diagnosisSummary += " Sin embargo, el perfil de madurez actual no destaca fortalezas consolidadas (con puntuación de 4 o 5) en los ejes evaluados.";
    }

    // Append dynamic weaknesses to the diagnosis
    if (weaknesses.length > 0) {
      const sortedWeaknesses = [...weaknesses].sort((a, b) => a.val - b.val);
      const mainWeakness = sortedWeaknesses[0];
      const secondWeakness = sortedWeaknesses[1];
      
      diagnosisSummary += ` Por otro lado, la viabilidad corre peligro latente por cuellos de botella severos, especialmente en la variable de: **"${mainWeakness.text}"** (puntaje crítico de ${mainWeakness.val}/5 en *${mainWeakness.subTitle}*)`;
      if (secondWeakness) {
        diagnosisSummary += ` e igualmente en **"${secondWeakness.text}"** (con puntaje inicial de ${secondWeakness.val}/5 en *${secondWeakness.subTitle}*), debiendo priorizarse estas áreas estratégicas de inmediato.`;
      } else {
        diagnosisSummary += `.`;
      }
    } else if (moderation.length > 0) {
      // If no extreme weaknesses but there are moderate risks (score 3)
      const mainModerate = moderation[0];
      diagnosisSummary += ` Aunque no cuenta con debilidades extremas (puntuaciones de 1 o 2), se observan elementos intermedios que actúan como frenos potenciales, tales como la variable de **"${mainModerate.text}"** (puntuación intermedia de 3/5 en *${mainModerate.subTitle}*).`;
    } else {
      diagnosisSummary += " Un factor sumamente alentador para el plan de trabajo es la ausencia absoluta de debilidades críticas o riesgos moderados de respuesta baja, indicando una base operativa excepcionalmente limpia.";
    }

    // Append barrier effects (Q34 - Q38 values)
    const activeBarriers: string[] = [];
    const val34 = Number(responses[34]) || 0; // falta de tiempo
    const val35 = Number(responses[35]) || 0; // falta de políticas
    const val38 = Number(responses[38]) || 0; // resistencia ética
    const val36 = Number(responses[36]) || 0; // demanda de profesores (positive facilitation)
    const val37 = Number(responses[37]) || 0; // plataformas (positive facilitation)

    if (val34 >= 4) activeBarriers.push("la severa limitación del tiempo institucional asignado");
    if (val35 >= 4) activeBarriers.push("la falta de un marco de políticas y lineamientos éticos de IA a nivel universidad");
    if (val38 >= 4) activeBarriers.push("la presencia de discusiones éticas o resistencias internas en el claustro educativo");

    if (activeBarriers.length > 0) {
      diagnosisSummary += ` Asimismo, los factores contextuales señalan como riesgos externos de alta relevancia para su caso: ${activeBarriers.join(" y ")}.`;
    }

    // --- Dynamic synthesis of IMMEDIATE ACTIONS ---
    // Each entry maps a question ID to a concrete, institution-agnostic action recommendation.
    const actionMapping: Record<number, string> = {
      1: "Designar formalmente a un coordinador o líder con responsabilidad explícita sobre el piloto de IA y comunicarlo a todos los actores implicados.",
      2: "Organizar una sesión de alineación estratégica con la coordinación de la unidad para definir el alcance pedagógico, las expectativas y los criterios de éxito del piloto.",
      3: "Presentar el proyecto piloto ante las autoridades académicas correspondientes y obtener un respaldo formal que proteja la participación docente.",
      5: "Impartir un micro-curso interno sobre fundamentos de IA generativa: alcances reales, limitaciones, sesgos y riesgos éticos, antes de interactuar con los docentes.",
      6: "Identificar dentro del equipo o en redes de innovación educativa cercanas a alguien con experiencia en transferencia tecnológica con docentes para que co-lidere el acompañamiento.",
      7: "Facilitar un taller práctico de diseño de prompts pedagógicos enfocado en co-crear materiales, rúbricas y planeaciones de clase con herramientas de IA.",
      8: "Revisar bitácoras o reportes de proyectos de innovación educativa previos de la unidad para recuperar lecciones aprendidas y evitar errores recurrentes.",
      10: "Abrir un espacio informal y seguro (una reunión breve, un canal en el chat institucional) para que el equipo exprese dudas e incomodidades sobre la IA antes del arranque.",
      11: "Acordar con los docentes participantes un marco de experimentación sin presión evaluativa: los resultados del piloto son datos, no evidencia de desempeño.",
      12: "Instaurar mini-reportes semanales rápidos (5 minutos por persona) para detectar bloqueos operativos antes de que escalen y ajustar el piloto sobre la marcha.",
      14: "Proteger formalmente al menos 3 horas semanales en la agenda del equipo coordinador, exclusivamente para las actividades del piloto, durante las 4–6 semanas.",
      15: "Designar un rol de soporte rotativo entre el equipo para atender dudas técnicas de los docentes, distribuyendo la carga sin saturar a ninguna persona.",
      16: "Usar los espacios institucionales ya existentes (comités, comunidades de práctica, sesiones de formación regular) para integrar el piloto sin crear cargas adicionales.",
      18: "Configurar un canal o espacio unificado en la plataforma colaborativa institucional disponible (LMS, Teams, Drive u otra) como repositorio central del piloto.",
      19: "Elaborar una guía visual de dos páginas que explique paso a paso cómo usar la herramienta de IA elegida junto con las plataformas de aula ya instaladas.",
      20: "Verificar antes del día 1 que todos los participantes tienen acceso activo a las herramientas y plataformas que se usarán, resolviendo credenciales con anticipación.",
      22: "Crear un espacio compartido (documento, tablero o canal) donde el equipo docente registre espontáneamente herramientas de IA que explore, con una nota breve sobre su experiencia.",
      23: "Localizar a los docentes que ya usan IA de forma autónoma en la unidad e invitarlos a compartir su experiencia como referentes internos al inicio del piloto.",
      24: "Recolectar y clasificar las dudas o temores previos expresados por los docentes sobre la IA, y diseñar la sesión de inducción respondiendo directamente a esas inquietudes.",
      26: "Coordinar con el área de soporte tecnológico institucional la verificación de conectividad y accesos en los espacios donde se realizarán los talleres del piloto.",
      27: "Establecer un canal de soporte express (mensaje directo, correo o chat) para resolver rápidamente problemas técnicos de acceso durante las semanas del piloto.",
      28: "Redactar y socializar un acuerdo de uso responsable de IA que establezca qué tipos de datos institucionales o de estudiantes no pueden procesarse en herramientas externas.",
      30: "Diseñar una encuesta de seguimiento semanal de tres preguntas (útil para el piloto, uso real de la IA, dificultades encontradas) usando cualquier herramienta de formularios disponible.",
      31: "Implementar una hoja de registro compartida donde los acompañantes documenten brevemente los usos de IA registrados cada semana: qué herramienta, para qué y con qué resultado.",
      32: "Agendar con anticipación la sesión final de sistematización e incluir a directivos, para garantizar que los hallazgos del piloto generen decisiones institucionales reales."
    };

    // Find scale questions in B and C with responses ≤ 3, sorted ascending (lowest = highest priority)
    const candidatesForAction: any[] = [];
    BLOCKS.forEach(block => {
      if (block.id === 'BARRERAS') return;
      block.subsections.forEach(sub => {
        sub.questions.forEach(q => {
          if (q.type === 'scale') {
            const val = Number(responses[q.id]);
            if (val !== undefined && !isNaN(val) && val > 0 && val <= 3) {
              candidatesForAction.push({ id: q.id, val });
            }
          }
        });
      });
    });

    // Sort to prioritize lowest scored items (1, then 2, then 3)
    candidatesForAction.sort((a, b) => a.val - b.val);

    // immediateActions is an array — each element renders as a numbered list item in the report
    const immediateActions: string[] = [];
    if (candidatesForAction.length > 0) {
      candidatesForAction.slice(0, 3).forEach((item) => {
        immediateActions.push(
          actionMapping[item.id] || "Diseñar sesiones de acompañamiento focalizado para fortalecer esta área crítica."
        );
      });
    } else {
      // High-performing case: all variables at 4–5
      immediateActions.push("Abrir formalmente el sandbox de IA institucional: habilitar un repositorio colaborativo de herramientas y prompts, convocar la reunión de inducción docente y estructurar la encuesta de seguimiento semanal.");
      immediateActions.push("Documentar desde el primer día los prompts pedagógicos más efectivos para construir un repositorio transferible a otras unidades.");
      immediateActions.push("Establecer un canal de retroalimentación rápida entre docentes y el equipo coordinador para capturar aprendizajes en tiempo real durante el piloto.");
    }

    // --- Dynamic synthesis of STRATEGIC MITIGATION ---
    let strategyText = "";
    
    // Core recommendation text by quadrant
    if (avgX < threshold && avgY < threshold) {
      strategyText = "Priorizar intensamente la formación básica en IA del equipo coordinador y convocar mesas de trabajo con el área de soporte tecnológico institucional antes de programar cualquier actividad docente del piloto.";
    } else if (avgX < threshold && avgY >= threshold) {
      strategyText = "Condicionar temporalmente el inicio técnico del piloto con profesores al entrenamiento y upskilling formal del equipo coordinador en prompts de co-diseño instruccional.";
    } else if (avgX >= threshold && avgY < threshold) {
      strategyText = "Poner en marcha el piloto acotándolo de forma exclusiva a una pequeña cohorte cerrada de profesores líderes (early-adopters) y usando herramientas gratuitas externas con directrices de privacidad rigurosas.";
    } else {
      strategyText = "Dar vía libre al cronograma estándar extendido de preparación de clases y rúbricas, sistematizando rigurosamente los prompts resultantes para nutrir el repositorio de transferencia interdepartamental.";
    }

    // Integrate Facilitators & Barriers Context for bespoke execution
    const facilitators: string[] = [];
    if (val36 >= 4) facilitators.push("la alta motivación y demanda manifestada por sus docentes");
    if (val37 >= 4) facilitators.push("la solidez de las plataformas corporativas existentes como Teams o Brightspace");

    let strategicAddon = "";
    if (facilitators.length > 0) {
      strategicAddon += ` Para garantizar el éxito, la estrategia de mitigación debe apalancarse en ${facilitators.join(" y ")}.`;
    }

    if (val34 >= 4) {
      strategicAddon += " Con el fin de mitigar la grave limitante de tiempo reportada (Bloque Barreras, calificación de 4 o 5), se sugiere reducir los talleres sincrónicos a solo cápsulas asincrónicas breves de 10 minutos y plantillas de prompts de un solo click.";
    }
    if (val35 >= 4) {
      strategicAddon += " Para subsanar la alta preocupación por la ausencia de lineamientos institucionales sobre IA, el equipo debe acordar y difundir un Decálogo Preliminar de Buenas Prácticas de Privacidad y Uso Ético en la semana uno.";
    }

    strategyText += strategicAddon;

    const proposal = {
      diagnosis: diagnosisSummary,
      immediateActions,   // string[] — renders as a numbered list
      strategy: strategyText
    };

    // Subblocks calculations:
    // B1: Questions 1, 2, 3
    const avgB1 = ((Number(responses[1]) || 0) + (Number(responses[2]) || 0) + (Number(responses[3]) || 0)) / 3;
    // B2: Questions 5, 6, 7, 8
    const avgB2 = ((Number(responses[5]) || 0) + (Number(responses[6]) || 0) + (Number(responses[7]) || 0) + (Number(responses[8]) || 0)) / 4;
    // B3: Questions 10, 11, 12
    const avgB3 = ((Number(responses[10]) || 0) + (Number(responses[11]) || 0) + (Number(responses[12]) || 0)) / 3;
    // B4: Questions 14, 15, 16
    const avgB4 = ((Number(responses[14]) || 0) + (Number(responses[15]) || 0) + (Number(responses[16]) || 0)) / 3;

    // C1: Questions 18, 19, 20
    const avgC1 = ((Number(responses[18]) || 0) + (Number(responses[19]) || 0) + (Number(responses[20]) || 0)) / 3;
    // C2: Questions 22, 23, 24
    const avgC2 = ((Number(responses[22]) || 0) + (Number(responses[23]) || 0) + (Number(responses[24]) || 0)) / 3;
    // C3: Questions 26, 27, 28
    const avgC3 = ((Number(responses[26]) || 0) + (Number(responses[27]) || 0) + (Number(responses[28]) || 0)) / 3;
    // C4: Questions 30, 31, 32
    const avgC4 = ((Number(responses[30]) || 0) + (Number(responses[31]) || 0) + (Number(responses[32]) || 0)) / 3;

    const subblockAvgs = [
      { id: 'B1', name: 'B1. Liderazgo y patrocinio del piloto', avg: avgB1, code: 'B1', block: 'B' },
      { id: 'B2', name: 'B2. Capacidades y experiencia del equipo', avg: avgB2, code: 'B2', block: 'B' },
      { id: 'B3', name: 'B3. Disposición al cambio y cultura de experimentación', avg: avgB3, code: 'B3', block: 'B' },
      { id: 'B4', name: 'B4. Tiempo y recursos disponibles', avg: avgB4, code: 'B4', block: 'B' },
      { id: 'C1', name: 'C1. Herramientas y plataformas existentes', avg: avgC1, code: 'C1', block: 'C' },
      { id: 'C2', name: 'C2. Prácticas actuales de uso de IA', avg: avgC2, code: 'C2', block: 'C' },
      { id: 'C3', name: 'C3. Condiciones técnicas y de soporte', avg: avgC3, code: 'C3', block: 'C' },
      { id: 'C4', name: 'C4. Capacidad de monitoreo y aprendizaje', avg: avgC4, code: 'C4', block: 'C' },
    ];

    // Subblocks with specific warning triggers for averages < 3.5
    const warnings: any[] = [];
    if (avgB1 < threshold) {
      warnings.push({
        sub: 'B1',
        title: 'Falta de articulación y respaldo en Liderazgo (B1)',
        message: "Falta articulación con decanos/directores de programa para respaldar el piloto. Es imprescindible asegurar el compromiso formal para blindar la participación de los docentes sin fricciones administrativas."
      });
    }
    if (avgB2 < threshold) {
      warnings.push({
        sub: 'B2',
        title: 'Brecha de Capacidades y Experiencia Pedagógica en IA (B2)',
        message: "El equipo coordinador necesita apropiarse primero del diseño de prompts pedagógicos antes de acompañar docentes. Se recomienda agendar talleres de asimilación interna urgentes previos al inicio del piloto."
      });
    }
    if (avgB4 < threshold) {
      warnings.push({
        sub: 'B4',
        title: 'Saturación en Disponibilidad de Tiempo y Recursos (B4)',
        message: "Existe un riesgo real de sobrecarga durante las 4–6 semanas del piloto. Recomendable negociar previamente con la coordinación la reducción temporal de otras cargas del equipo para evitar el abandono o la subutilización pedagógica."
      });
    }
    if (avgB3 < threshold) {
      warnings.push({
        sub: 'B3',
        title: 'Baja Disposición al Cambio y Cultura de Experimentación (B3)',
        message: "La escasa apertura a la experimentación puede bloquear la adopción del piloto desde adentro. Se recomienda facilitar sesiones de sensibilización previas y crear un espacio seguro para innovar sin presión de resultados inmediatos antes de arrancar el piloto formal."
      });
    }
    if (avgC1 < threshold) {
      warnings.push({
        sub: 'C1',
        title: 'Ecosistema Digital Insuficiente para Sostener el Piloto (C1)',
        message: "Las plataformas digitales actuales son insuficientes, poco adoptadas o presentan problemas de acceso. Es necesario resolver credenciales, permisos y canales institucionales antes de introducir cualquier herramienta de IA."
      });
    }
    if (avgC2 < threshold) {
      warnings.push({
        sub: 'C2',
        title: 'Ausencia de Cultura Previa de Uso de IA (C2)',
        message: "El bajo uso actual de IA generativa indica que para muchos participantes el piloto será su primera exposición real a estas herramientas. La inducción debe diseñarse sin suponer conocimiento previo y con un ritmo gradual de adopción."
      });
    }
    if (avgC3 < threshold) {
      warnings.push({
        sub: 'C3',
        title: 'Vulnerabilidades Técnicas y de Cumplimiento (C3)',
        message: "Urgencia de definir con el área de soporte tecnológico y las autoridades correspondientes los lineamientos de privacidad de datos antes de procesar información de estudiantes o de la institución en herramientas externas de IA."
      });
    }
    if (avgC4 < threshold) {
      warnings.push({
        sub: 'C4',
        title: 'Capacidad de Monitoreo y Sistematización Débil (C4)',
        message: "Sin mecanismos de seguimiento establecidos, el piloto puede producir experiencias valiosas que se pierdan por falta de documentación. Crear antes del arranque al menos una encuesta de feedback semanal y un registro de uso básico."
      });
    }

    return {
      avgX,
      avgY,
      quadrantName,
      quadrantColor,
      quadrantBg,
      quadrantBorder,
      proposal,
      subblockAvgs,
      warnings,
      strengths,
      weaknesses,
      moderation
    };
  };

  // ── Welcome / Landing Screen ──────────────────────────────────────────────
  if (!isFinalized && !isStarted) {
    return (
      <div className="min-h-screen bg-natural-bg flex flex-col font-sans">
        {/* Header */}
        <header className="h-20 bg-white border-b border-natural-border flex items-center px-6 md:px-8 shadow-sm shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-natural-accent rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-sm">F</div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-natural-text uppercase leading-none mb-1">FOCO HUB</h1>
              <p className="text-[9px] text-[#8a8a7e] uppercase tracking-widest font-bold">Claridad estratégica para la evolución educativa.</p>
            </div>
          </div>
        </header>

        {/* Hero */}
        <main className="flex-1 flex items-center justify-center px-6 py-8 md:px-10">
          <div className="max-w-6xl w-full space-y-5">

            {/* Main card — 2-column on large screens */}
            <div className="bg-white rounded-3xl border border-natural-border shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-2 h-full bg-natural-accent" />

              <div className="p-8 md:p-12 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start">

                {/* ── Left column: Hero text + CTA ── */}
                <div className="space-y-7">
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 bg-[#efefe9] px-3 py-1.5 rounded-full text-[10px] font-bold text-[#5A5A40] uppercase tracking-widest">
                      <Sparkles className="w-3 h-3" /> Diagnóstico de Madurez en IA · Educación Superior
                    </div>
                    <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-natural-text leading-tight">
                      ¿Está lista tu unidad para implementar IA en la práctica docente?
                    </h2>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      Foco Hub evalúa la preparación de tu unidad académica o centro de apoyo docente para implementar un piloto de IA en diseño de materiales, planeación de clase y estructuración de actividades. El resultado es un diagnóstico estratégico con una recomendación concreta y un plan de acción en tres fases.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() => setIsStarted(true)}
                      className="flex items-center justify-center gap-3 px-8 py-4 bg-natural-accent text-white font-bold text-sm uppercase tracking-wider rounded-xl shadow-md hover:opacity-95 transition-all cursor-pointer"
                    >
                      Comenzar Diagnóstico
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {history.length > 0 && (
                      <button
                        onClick={() => { loadDiagnosticFromHistory(history[0]); }}
                        className="flex items-center justify-center gap-2 px-6 py-4 border border-natural-border bg-white text-natural-accent font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-natural-nav transition-all cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        Ver último informe ({history.length} guardado{history.length !== 1 ? 's' : ''})
                      </button>
                    )}
                  </div>
                </div>

                {/* ── Right column: Value props + who ── */}
                <div className="space-y-4">
                  {/* Value props — horizontal items */}
                  <div className="space-y-3">
                    {[
                      { icon: <Clock className="w-4 h-4 text-natural-accent shrink-0" />, label: "15–20 minutos", desc: "Tiempo estimado para completar el diagnóstico." },
                      { icon: <ClipboardList className="w-4 h-4 text-natural-accent shrink-0" />, label: "39 preguntas", desc: "Escala de madurez y preguntas abiertas para diagnóstico mixto." },
                      { icon: <FileCheck className="w-4 h-4 text-natural-accent shrink-0" />, label: "Informe descargable", desc: "Reporte ejecutivo con matriz 2D, alertas y hoja de ruta por cuadrante." },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3 p-4 bg-natural-bg rounded-2xl border border-natural-border">
                        <div className="mt-0.5">{item.icon}</div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">{item.label}</p>
                          <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Who should fill it */}
                  <div className="p-5 bg-[#f7f7f2] rounded-2xl border border-natural-border">
                    <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-natural-accent mb-3">¿Quién debe responder?</h4>
                    <div className="space-y-2">
                      {[
                        "Coordinadores o directores de unidades académicas",
                        "Líderes de centros de apoyo a la docencia",
                        "Responsables de innovación educativa o LMS",
                        "Decanos o jefes de área con interés en IA educativa",
                      ].map((role, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-slate-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-natural-accent shrink-0" />
                          {role}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Framework note */}
            <p className="text-center text-[11px] text-slate-400 leading-relaxed px-4">
              Basado en el marco de{" "}
              <strong className="text-slate-500">AI Literacy for Teachers — UNESCO</strong>
              {" "}· Dimensiones B (Capacidad Humana) y C (Infraestructura y Prácticas de Uso)
            </p>
          </div>
        </main>

        <footer className="h-12 bg-natural-nav border-t border-natural-border px-8 flex items-center justify-between text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest shrink-0">
          <div>Foco Hub · Diagnóstico de Madurez en IA</div>
          <div>© 2026 FOCO HUB</div>
        </footer>
      </div>
    );
  }

  // ── Report & Questionnaire views ──────────────────────────────────────────
  if (isFinalized) {
    const results = getResults();
    const threshold = 3.5;

    // Mapping coordinate position points to stay within 2D plot bounds beautifully
    // Coordinate plane goes from min 1 to max 5. Normalized percentage formula: (v - 1) / 4 * 100
    const dotX = Math.min(Math.max(((results.avgX - 1) / 4) * 100, 0), 100);
    const dotY = Math.min(Math.max(((results.avgY - 1) / 4) * 100, 0), 100);

    // Quadrant active states — determines which cell gets highlighted
    // acotadoFormacionActive: B bajo / C alto (infra ok, team needs training)
    const acotadoFormacionActive = results.avgX < threshold && results.avgY >= threshold;
    // estandarActive: B alto / C alto (both ready)
    const estandarActive         = results.avgX >= threshold && results.avgY >= threshold;
    // fase0Active: B bajo / C bajo (neither ready)
    const fase0Active            = results.avgX < threshold && results.avgY < threshold;
    // condicionadoActive: B alto / C bajo (team ready, infra blocks it)
    const condicionadoActive     = results.avgX >= threshold && results.avgY < threshold;

    // ── Roadmap data — shared between report (removed) and plan view ─────────
    type Phase = { phase: string; weeks: string; title: string; objective: string; items: string[]; deliverable: string };
    type SuccessCriterion = { label: string; target: string };
    type RoadmapConfig = {
      badge: string;
      summary: string;
      phases: Phase[];
      successCriteria: SuccessCriterion[];
      colorSet: { bg: string; border: string; badge: string; num: string; dot: string };
    };

    const roadmapMap: Record<string, RoadmapConfig> = {
      "Piloto Estándar Ampliado": {
        badge: "Piloto Estándar Ampliado",
        summary: "Condiciones óptimas. Puedes arrancar con un piloto amplio, bien instrumentado y con alto potencial de impacto pedagógico real.",
        colorSet: { bg: "bg-emerald-50/60", border: "border-emerald-200", badge: "bg-emerald-100 text-emerald-800", num: "text-emerald-700", dot: "bg-emerald-500" },
        phases: [
          { phase: "1", weeks: "Sem. 1–2", title: "Activación del Piloto",
            objective: "Establecer las condiciones organizativas para arrancar con respaldo institucional claro y un grupo piloto bien definido.",
            items: [
              "Reunión de lanzamiento con coordinación, equipo docente seleccionado y enlace técnico.",
              "Definir grupo piloto de 8–15 docentes, caso de uso específico y métricas de éxito del piloto.",
              "Establecer roles: líder del piloto, persona de soporte técnico y enlace pedagógico.",
              "Activar repositorio compartido y canales de comunicación para el grupo piloto.",
              "Socializar el marco de uso ético de la IA: qué sí, qué no y cómo manejar datos académicos.",
            ],
            deliverable: "Acta de lanzamiento con roles, alcance, métricas y compromisos firmados",
          },
          { phase: "2", weeks: "Sem. 3–4", title: "Implementación Activa",
            objective: "Poner en marcha el uso de IA con los docentes seleccionados, recoger evidencia sistemática y ajustar el acompañamiento sobre la marcha.",
            items: [
              "Sesiones prácticas de co-diseño de materiales y planeación de clase con herramientas de IA.",
              "Registro semanal de prompts utilizados, resultados obtenidos y retroalimentación docente.",
              "Revisión de medio término: identificar docentes con mayor adopción y detectar fricciones.",
              "Ajuste de la estrategia de acompañamiento pedagógico según los hallazgos de la primera semana.",
              "Soporte técnico continuo y resolución ágil de incidentes dentro del grupo piloto.",
            ],
            deliverable: "Bitácora de sesiones con prompts efectivos y retroalimentación docente sistematizada",
          },
          { phase: "3", weeks: "Sem. 5–6", title: "Evaluación y Escalamiento",
            objective: "Analizar los resultados del piloto, sistematizar aprendizajes y presentar una propuesta de escalamiento basada en evidencia.",
            items: [
              "Análisis de evidencias: satisfacción docente, tasa de adopción y calidad de materiales producidos.",
              "Sistematizar los prompts más efectivos en un repositorio institucional reutilizable.",
              "Elaborar informe ejecutivo del piloto: hallazgos, métricas de impacto y lecciones aprendidas.",
              "Presentar resultados a directivos con propuesta de escalamiento y condiciones requeridas.",
              "Definir el alcance, cronograma y recursos necesarios para la siguiente fase del piloto.",
            ],
            deliverable: "Informe ejecutivo del piloto + repositorio institucional de prompts pedagógicos",
          },
        ],
        successCriteria: [
          { label: "Tasa de adopción docente", target: "≥ 70% de los participantes produce al menos 1 material con IA que usa efectivamente en clase" },
          { label: "Satisfacción del grupo piloto", target: "Promedio ≥ 4/5 en encuesta de experiencia aplicada al cierre del piloto" },
          { label: "Repertorio institucional", target: "≥ 20 prompts pedagógicos documentados, probados y clasificados por tipo de uso" },
          { label: "Decisión de escalamiento", target: "Dirección aprueba propuesta de siguiente fase con alcance, cronograma y recursos definidos" },
        ],
      },
      "Piloto Condicionado": {
        badge: "Piloto Condicionado",
        summary: "El equipo está listo, pero la infraestructura limita el alcance. El piloto debe diseñarse alrededor de lo que ya existe mientras se construye el caso para mejorar.",
        colorSet: { bg: "bg-amber-50/60", border: "border-amber-200", badge: "bg-amber-100 text-amber-800", num: "text-amber-700", dot: "bg-amber-500" },
        phases: [
          { phase: "1", weeks: "Sem. 1–2", title: "Preparación Técnica y Diseño Acotado",
            objective: "Mapear con precisión las limitaciones de infraestructura y diseñar el piloto alrededor de lo que sí está disponible hoy.",
            items: [
              "Auditoría de accesos, herramientas disponibles y lineamientos de privacidad institucional.",
              "Diseñar el piloto exclusivamente alrededor de herramientas ya disponibles, sin requerir infraestructura nueva.",
              "Identificar y documentar las brechas técnicas que no se pueden resolver en el corto plazo.",
              "Firmar acuerdo preliminar de uso ético y manejo responsable de datos académicos.",
              "Establecer un protocolo de escalada para incidentes técnicos durante la ejecución del piloto.",
            ],
            deliverable: "Mapa de capacidades técnicas disponibles y lista priorizada de brechas a gestionar",
          },
          { phase: "2", weeks: "Sem. 3–4", title: "Piloto Mínimo Viable",
            objective: "Demostrar valor pedagógico con los recursos existentes y documentar las fricciones técnicas como evidencia sólida para el caso de mejora.",
            items: [
              "Implementar con 3–5 docentes y un único caso de uso bien acotado y controlable.",
              "Documentar cada fricción técnica e infraestructural encontrada, con impacto pedagógico asociado.",
              "Recoger testimonios directos de docentes sobre cómo la infraestructura limita la experiencia.",
              "Medir el impacto pedagógico alcanzado dentro de las restricciones actuales.",
              "Registrar qué funciona bien dentro de los límites existentes para preservarlo en la siguiente fase.",
            ],
            deliverable: "Registro de fricciones técnicas con impacto documentado y evidencia de valor pedagógico",
          },
          { phase: "3", weeks: "Sem. 5–6", title: "Caso de Negocio para Infraestructura",
            objective: "Convertir los hallazgos del piloto en una propuesta ejecutiva que justifique la inversión en infraestructura para habilitar el escalamiento.",
            items: [
              "Consolidar hallazgos técnicos en un memo ejecutivo dirigido al área de TI y la Rectoría.",
              "Proponer inversiones específicas de infraestructura con justificación de impacto pedagógico.",
              "Cuantificar el costo-oportunidad de no mejorar la infraestructura en términos de adopción docente.",
              "Definir hitos técnicos concretos que deben cumplirse antes de autorizar un piloto ampliado.",
              "Decidir con dirección: ¿escalar con infraestructura mejorada o mantener el alcance mínimo?",
            ],
            deliverable: "Memo ejecutivo de inversión en infraestructura con propuesta de escalamiento condicional",
          },
        ],
        successCriteria: [
          { label: "Brechas técnicas documentadas", target: "100% de las fricciones identificadas tienen impacto pedagógico asociado y están registradas" },
          { label: "Valor pedagógico demostrado", target: "≥ 3 docentes reportan mejora tangible en calidad o velocidad de preparación de materiales" },
          { label: "Caso de negocio aprobado", target: "Memo de infraestructura revisado y aceptado formalmente por TI y Rectoría" },
          { label: "Hitos técnicos priorizados", target: "≥ 3 requisitos de infraestructura con fecha de resolución y responsable asignados" },
        ],
      },
      "Piloto Acotado + Formación": {
        badge: "Piloto Acotado + Formación",
        summary: "La infraestructura está disponible, pero el equipo necesita apropiarse primero de la IA. La formación intensiva previa es la condición de entrada al piloto.",
        colorSet: { bg: "bg-blue-50/60", border: "border-blue-200", badge: "bg-blue-100 text-blue-800", num: "text-blue-700", dot: "bg-blue-500" },
        phases: [
          { phase: "1", weeks: "Sem. 1–2", title: "Formación Interna Intensiva",
            objective: "Construir el mínimo de confianza y competencia en IA necesario para que el equipo pueda acompañar a los docentes con seguridad.",
            items: [
              "Micro-curso de IA pedagógica para el equipo coordinador (2–4 horas enfocadas en el caso de uso).",
              "Práctica interna de prompting: cada miembro diseña al menos un material real con IA.",
              "Definir vocabulario común del equipo sobre IA para facilitar la comunicación con los docentes.",
              "Seleccionar 3–5 docentes 'champions' con mayor apertura al cambio e innovación.",
              "Co-diseñar el plan de acompañamiento específico para el piloto acotado con esos champions.",
            ],
            deliverable: "Equipo formado con al menos un material diseñado con IA por participante y champions seleccionados",
          },
          { phase: "2", weeks: "Sem. 3–4", title: "Piloto con Docentes Champions",
            objective: "Demostrar que la combinación de formación previa y acompañamiento cercano funciona como palanca de adopción inicial.",
            items: [
              "Implementar un único caso de uso bien delimitado: diseño de materiales o planeación de clase.",
              "Acompañamiento cercano por parte del equipo formado durante todas las sesiones del piloto.",
              "Documentar la curva de aprendizaje del equipo docente: confianza, errores frecuentes y avances.",
              "Sesiones de reflexión semanales para identificar ajustes al proceso de adopción.",
              "Registrar qué aspectos de la formación previa resultaron más útiles para los docentes en práctica.",
            ],
            deliverable: "Bitácora de adopción de los docentes champions con curva de aprendizaje documentada",
          },
          { phase: "3", weeks: "Sem. 5–6", title: "Evaluación de Capacidades y Decisión",
            objective: "Medir el nivel real de capacidad construido durante el piloto y decidir si las condiciones están dadas para ampliar el alcance.",
            items: [
              "Medir confianza, competencia pedagógica y nivel de adopción autónoma del equipo docente.",
              "Comparar el nivel de capacidad al inicio vs. al final del piloto con evidencia concreta.",
              "Identificar qué competencias aún hacen falta para sostener un piloto más amplio.",
              "Decidir: ¿escalar a más docentes o profundizar el acompañamiento a los champions actuales?",
              "Publicar lecciones aprendidas y proponer el programa de formación para la siguiente cohorte.",
            ],
            deliverable: "Reporte de capacidades construidas + programa de formación para escalar a nuevos docentes",
          },
        ],
        successCriteria: [
          { label: "Adopción autónoma de champions", target: "≥ 3 de los 5 docentes champions usan IA sin acompañamiento al cierre del piloto" },
          { label: "Confianza del equipo coordinador", target: "Autopercepción de competencia en IA ≥ 4/5 al finalizar la intervención formativa" },
          { label: "Curva de aprendizaje documentada", target: "Bitácora completa con avances, errores frecuentes y puntos de inflexión por cada docente" },
          { label: "Programa de formación listo", target: "Propuesta validada para la siguiente cohorte con objetivos, metodología y cronograma definidos" },
        ],
      },
      "No Hacer Piloto": {
        badge: "Fase 0 — Preparación Previa",
        summary: "Ni las capacidades ni la infraestructura son suficientes aún. La prioridad es cerrar brechas concretas antes de comprometer recursos en un piloto formal.",
        colorSet: { bg: "bg-rose-50/60", border: "border-rose-200", badge: "bg-rose-100 text-rose-800", num: "text-rose-700", dot: "bg-rose-500" },
        phases: [
          { phase: "1", weeks: "Sem. 1–2", title: "Diagnóstico de Brechas",
            objective: "Entender con precisión qué condiciones específicas deben resolverse antes de comprometer recursos en un piloto.",
            items: [
              "Identificar y priorizar las 3 brechas más críticas de capacidad e infraestructura a cerrar.",
              "Mapear qué brechas pueden resolverse internamente y cuáles requieren apoyo o inversión institucional.",
              "Establecer métricas de preparación: ¿qué puntaje en Foco Hub indica que estamos listos para un piloto?",
              "Elaborar un plan de preparación con responsables, plazos y recursos necesarios para cada brecha.",
              "Sensibilizar a coordinación sobre los riesgos concretos de lanzar un piloto sin condiciones mínimas.",
            ],
            deliverable: "Mapa de brechas priorizadas con plan de cierre, responsables y métricas de preparación",
          },
          { phase: "2", weeks: "Sem. 3–4", title: "Preparación Base",
            objective: "Comenzar a mover los indicadores más críticos de capacidad e infraestructura para habilitar el futuro piloto.",
            items: [
              "Formación introductoria en IA generativa para el equipo coordinador (enfocada en el caso de uso).",
              "Gestionar acceso a herramientas digitales mínimas necesarias para el futuro piloto.",
              "Identificar aliados internos: TI, innovación y docentes early adopters que puedan liderar el cambio.",
              "Establecer lineamientos preliminares de privacidad y uso ético de la IA en la institución.",
              "Documentar el punto de partida como línea base para medir el avance en el re-diagnóstico.",
            ],
            deliverable: "Equipo con formación básica en IA, lineamientos institucionales definidos y aliados identificados",
          },
          { phase: "3", weeks: "Sem. 5–6", title: "Re-evaluación y Planificación Formal",
            objective: "Medir el avance real de la preparación y definir si ya existen condiciones para comprometerse con un primer piloto.",
            items: [
              "Reaplicar el diagnóstico Foco Hub para medir el progreso alcanzado en las dimensiones B y C.",
              "Comparar puntajes iniciales vs. actuales e identificar qué brechas se han cerrado efectivamente.",
              "Definir una fecha tentativa para lanzar el piloto si los indicadores superan el umbral requerido.",
              "Construir el business case con evidencia de preparación para obtener apoyo directivo y recursos.",
              "Establecer criterios de entrada mínimos al piloto para no repetir el ciclo de preparación.",
            ],
            deliverable: "Re-diagnóstico completado + business case para el primer piloto formal con fecha tentativa",
          },
        ],
        successCriteria: [
          { label: "Re-diagnóstico completado", target: "Puntajes B y C superan 3.0 en el re-diagnóstico Foco Hub aplicado a las 8–12 semanas" },
          { label: "Brechas cerradas", target: "Al menos 2 de las 3 brechas críticas identificadas muestran progreso documentado y verificable" },
          { label: "Respaldo institucional asegurado", target: "Coordinación y al menos 1 directivo validan formalmente el business case del primer piloto" },
          { label: "Aliados identificados", target: "≥ 3 docentes early adopters confirmados y disponibles para participar en el piloto formal" },
        ],
      },
    };

    const rm = roadmapMap[results.quadrantName] ?? roadmapMap["No Hacer Piloto"];
    const cs = rm.colorSet;

    // ── Plan de Acción view — dedicated full-page route ──────────────────────
    if (activeView === 'plan') {
      const downloadPlanPDF = async () => {
        setIsDownloading(true);
        const originalTitle = document.title;
        try {
          const cleanName = (activeClientName || "Foco_Hub")
            .trim().replace(/[^a-zA-Z0-9 -]/g, "").replace(/\s+/g, "_");
          document.title = `Plan_Accion_${cleanName}`;
          window.print();
        } catch (err) {
          console.error("Error al abrir diálogo de impresión:", err);
        } finally {
          document.title = originalTitle;
          setIsDownloading(false);
        }
      };

      return (
        <div className="min-h-screen bg-natural-bg flex flex-col font-sans">

          {/* ── Plan Header (non-printable) ── */}
          <header className="h-20 bg-white border-b border-natural-border flex items-center justify-between px-6 md:px-8 shrink-0 shadow-sm z-10 non-printable">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setActiveView('report')}
                className="flex items-center gap-2 px-4 py-2 text-natural-accent hover:bg-natural-nav transition-all font-bold text-xs uppercase tracking-wider border border-natural-border rounded-lg bg-white shadow-xs cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Informe
              </button>
              <div className="h-5 w-px bg-natural-border hidden sm:block" />
              <div className="hidden sm:block">
                <h1 className="text-sm font-bold tracking-tight text-natural-text uppercase leading-none mb-0.5">
                  PLAN DE ACCIÓN · FOCO HUB
                </h1>
                <p className="text-[9px] text-[#8a8a7e] uppercase tracking-widest font-bold">
                  {activeClientName || "Diagnóstico sin nombre"}
                </p>
              </div>
            </div>
            <button
              onClick={downloadPlanPDF}
              disabled={isDownloading}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm transition-all cursor-pointer"
            >
              {isDownloading ? (
                <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Generando...</>
              ) : (
                <><FileDown className="w-3.5 h-3.5" /> Exportar Plan (PDF)</>
              )}
            </button>
          </header>

          {/* ── Printable header ── */}
          <div className="hidden print:block border-b-2 border-natural-accent pb-4 mb-2 px-8 pt-6">
            <div className="flex justify-between items-end">
              <div>
                <h5 className="text-[10px] font-black tracking-widest text-[#5A5A40] uppercase">PLAN DE ACCIÓN ESTRATÉGICO · FOCO HUB</h5>
                <h2 className="text-xl font-serif font-bold text-natural-text uppercase mt-1">{activeClientName || "Diagnóstico"}</h2>
              </div>
              <div className="text-right text-[9px] font-mono text-slate-400">Generado: {new Date().toLocaleDateString('es-CO')}</div>
            </div>
          </div>

          {/* ── Main Content ── */}
          <main className="flex-1 overflow-y-auto px-6 py-8 md:px-10">
            <div className="max-w-5xl mx-auto space-y-8 pb-16">

              {/* 1 ── Hero Card */}
              <div
                className={`p-6 md:p-10 rounded-3xl border-2 shadow-sm ${results.quadrantColor} break-inside-avoid`}
                style={{ breakInside: 'avoid' }}
              >
                <div className="space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-5">
                    <div className="flex-1 space-y-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest opacity-60">
                        Plan de Acción Derivado · Foco Hub
                      </span>
                      <h2 className="text-3xl md:text-4xl font-serif font-bold leading-none uppercase">
                        {rm.badge}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="bg-white/50 rounded-2xl px-5 py-3 border border-black/8 text-center">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">Capacidad Humana (B)</p>
                        <p className="text-3xl font-serif font-bold leading-none mt-0.5">{results.avgX.toFixed(2)}</p>
                      </div>
                      <div className="bg-white/50 rounded-2xl px-5 py-3 border border-black/8 text-center">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">Infraestructura (C)</p>
                        <p className="text-3xl font-serif font-bold leading-none mt-0.5">{results.avgY.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm md:text-base leading-relaxed text-slate-800 bg-white/40 p-4 rounded-xl border border-black/5 italic">
                    "{rm.summary}"
                  </p>
                </div>
              </div>

              {/* 2 ── Implementation Plan - Rich Phase Cards */}
              <section className="bg-white rounded-3xl border border-natural-border p-6 md:p-10 shadow-sm space-y-6 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                <div className="border-b border-natural-border pb-5">
                  <span className="text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">HOJA DE RUTA · 4–6 SEMANAS</span>
                  <h2 className="text-2xl font-serif font-bold text-natural-text uppercase mt-0.5">Plan de Implementación</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Cada fase tiene un objetivo claro, acciones concretas y un entregable esperado al cierre.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {rm.phases.map((ph) => (
                    <div
                      key={ph.phase}
                      className={`p-6 rounded-2xl border space-y-4 break-inside-avoid ${cs.bg} ${cs.border}`}
                      style={{ breakInside: 'avoid' }}
                    >
                      {/* Phase header */}
                      <div className="flex items-center justify-between">
                        <span className={`text-[9px] font-extrabold uppercase tracking-widest ${cs.num}`}>
                          {ph.weeks}
                        </span>
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black text-white ${cs.dot}`}>
                          {ph.phase}
                        </span>
                      </div>

                      {/* Title */}
                      <h4 className="text-base font-bold text-slate-800 leading-snug">{ph.title}</h4>

                      {/* Objective */}
                      <p className="text-[11px] text-slate-500 leading-relaxed italic border-t border-black/5 pt-3">
                        {ph.objective}
                      </p>

                      {/* Action items */}
                      <ul className="space-y-2.5 border-t border-black/5 pt-3">
                        {ph.items.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className={`w-1.5 h-1.5 rounded-full mt-[5px] shrink-0 ${cs.dot}`} />
                            <span className="text-[12px] text-slate-700 leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Deliverable */}
                      <div className={`flex items-start gap-2 p-3 rounded-xl bg-white/70 border ${cs.border}`}>
                        <FileCheck className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${cs.num}`} />
                        <div>
                          <p className={`text-[8px] font-black uppercase tracking-widest ${cs.num} mb-0.5`}>Entregable clave</p>
                          <p className="text-[11px] font-semibold text-slate-700 leading-snug">{ph.deliverable}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3 ── Success Criteria */}
              <section className="bg-white rounded-3xl border border-natural-border p-6 md:p-10 shadow-sm space-y-6 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                <div className="border-b border-natural-border pb-5">
                  <span className="text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">INDICADORES DE ÉXITO</span>
                  <h2 className="text-2xl font-serif font-bold text-natural-text uppercase mt-0.5">Criterios de Éxito del Piloto</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Métricas específicas para este cuadrante que permiten determinar si el piloto cumplió su propósito.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {rm.successCriteria.map((criterion, i) => (
                    <div
                      key={i}
                      className={`p-4 rounded-2xl border ${cs.bg} ${cs.border} space-y-2 break-inside-avoid`}
                      style={{ breakInside: 'avoid' }}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0 ${cs.dot}`}>
                          {i + 1}
                        </span>
                        <p className={`text-[10px] font-extrabold uppercase tracking-widest ${cs.num}`}>{criterion.label}</p>
                      </div>
                      <p className="text-[12px] text-slate-700 leading-relaxed pl-7">{criterion.target}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4 ── Attribution */}
              <div className="p-5 bg-white rounded-2xl border border-natural-border text-center space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8a8a7e]">
                  Diagnóstico: {activeClientName || "Sin nombre"} · Generado con Foco Hub
                </p>
                <p className="text-[10px] text-slate-400">
                  Basado en el marco de{" "}
                  <strong className="text-slate-500">AI Literacy for Teachers — UNESCO</strong>
                  {" "}· Dimensiones B (Capacidad Humana) y C (Infraestructura y Prácticas de Uso)
                </p>
              </div>

            </div>
          </main>

          <footer className="h-12 bg-natural-nav border-t border-natural-border px-8 flex items-center justify-between text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest shrink-0 non-printable">
            <div>Foco Hub · Plan de Acción</div>
            <div>© 2026 FOCO HUB</div>
          </footer>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-natural-bg flex flex-col font-sans">
        {/* Navigation / Header - Hidden on Print */}
        <header className="h-20 bg-white border-b border-natural-border flex items-center justify-between px-6 md:px-8 shrink-0 shadow-sm z-10 non-printable">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-natural-accent rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-sm">F</div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-natural-text uppercase leading-none mb-1">INFORME DE MADUREZ · FOCO HUB</h1>
              <p className="text-[9px] text-[#8a8a7e] uppercase tracking-widest font-bold font-sans">EVALUACIONES GUARDADAS: {history.length}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setIsFinalized(false);
                setIsStarted(true); // go to form, not welcome screen
                setActiveView('report');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 px-5 py-2.5 text-natural-accent hover:bg-natural-nav transition-all font-bold text-xs uppercase tracking-wider border border-natural-border rounded-lg bg-white shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Editar Respuestas
            </button>
            <button
              onClick={() => { setActiveView('plan'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="flex items-center gap-2 px-5 py-2.5 bg-natural-accent text-white hover:opacity-95 transition-all font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              Ver Plan de Acción
            </button>
            <button
              onClick={startNewDiagnostic}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#4a4a35] text-white hover:opacity-95 transition-all font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm cursor-pointer"
            >
              + Iniciar Nuevo
            </button>
          </div>
        </header>

        {/* Content wrap with Left History Sidebar and Main Viewport */}
        <div className="max-w-[1400px] mx-auto w-full flex-1 flex flex-col md:flex-row overflow-hidden bg-white md:bg-transparent">
          
          {/* Left History Sidebar (Hidden on Print) */}
          <aside className="w-full md:w-72 bg-natural-nav border-r border-natural-border flex flex-col shrink-0 overflow-y-auto non-printable">
            <div className="p-6 pb-4 border-b border-natural-border/30">
              <div className="text-[10px] font-extrabold text-[#8a8a7e] uppercase tracking-wider mb-2">Historial de Evaluaciones</div>
              <p className="text-[11px] text-slate-500 leading-normal">Haga clic en cualquiera de estos diagnósticos guardados para proyectar su informe ejecutivo.</p>
            </div>

            <div className="flex-1 p-4 space-y-2 overflow-y-auto max-h-[350px] md:max-h-[500px]">
              {history.length === 0 ? (
                <div className="p-4 bg-white/50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                  No hay registros guardados en el historial local.
                </div>
              ) : (
                history.map(item => {
                  const isCurrent = currentRecordId === item.id;
                  return (
                    <div 
                      key={item.id}
                      className={`group flex items-center justify-between p-3 rounded-xl border transition-all ${
                        isCurrent 
                          ? "bg-natural-accent/15 border-natural-accent text-natural-text font-semibold" 
                          : "bg-white border-natural-border/60 text-slate-705 hover:bg-slate-50"
                      }`}
                    >
                      <button
                        onClick={() => loadDiagnosticFromHistory(item)}
                        className="flex-1 text-left min-w-0"
                      >
                        <p className="text-xs font-bold truncate pr-1 uppercase text-slate-800 tracking-tight">{item.clientName}</p>
                        <p className="text-[9px] text-slate-400 font-mono mt-0.5">{item.date}</p>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteFromHistory(item.id, item.clientName);
                        }}
                        className="p-1.5 text-slate-300 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-opacity"
                        title="Eliminar de mi historial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-6 border-t border-natural-border/50 bg-[#eaeaef]/20 mt-auto">
              <button 
                onClick={startNewDiagnostic}
                className="w-full flex items-center justify-center gap-2 py-3 bg-natural-accent text-white rounded-xl shadow-xs hover:opacity-95 transition-all text-xs font-bold uppercase tracking-wider"
              >
                + NUEVO DIAGNÓSTICO
              </button>
            </div>
          </aside>

          {/* Main Viewport containing the fully Printable Report */}
          <main className="flex-1 bg-natural-bg p-4 md:p-8 overflow-y-auto" id="informe-final-window">
            <div className="max-w-4xl mx-auto space-y-10 pb-24" id="informe-final">
              
              {/* Printable PDF Header (Visible during pdf export process) */}
              <div className="hidden print:block border-b-2 border-natural-accent pb-4 mb-4">
                <div className="flex justify-between items-end">
                  <div>
                    <h5 className="text-[10px] font-black tracking-widest text-[#5A5A40] uppercase">INFORME TÉCNICO DE MADUREZ EN IA</h5>
                    <h2 className="text-xl font-serif font-bold text-natural-text uppercase mt-1">Foco Hub • Diagnóstico de Madurez IA</h2>
                  </div>
                  <div className="text-right text-[9px] font-mono text-slate-400">
                    Fecha de Generación: {new Date().toLocaleDateString('es-CO')}
                  </div>
                </div>
              </div>

              {/* Executive Header Card */}
              <div className="bg-white rounded-3xl border border-natural-border p-6 md:p-8 shadow-sm relative overflow-hidden break-inside-avoid" style={{ breakInside: 'avoid' }}>
                <div className="absolute top-0 left-0 w-2 h-full bg-natural-accent" />
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 flex-1">
                    <div className="inline-flex items-center gap-2 bg-[#efefe9] px-3 py-1 rounded-full text-[10px] font-bold text-[#5A5A40] uppercase tracking-widest">
                      <Award className="w-3 h-3" /> ANALÍTICA DE MADUREZ INSTITUCIONAL
                    </div>
                    <h1 className="text-3xl md:text-4xl font-serif font-bold text-natural-text leading-tight uppercase">
                      DIAGNÓSTICO: {activeClientName || "Institución Educativa"}
                    </h1>
                    <p className="text-xs md:text-sm text-slate-500 max-w-3xl leading-relaxed">
                      <strong>Caso de Uso Ancla:</strong> Piloto de IA para apoyo docente en diseño de materiales, planeación de clase y estructuración inicial de actividades académicas en una única unidad piloto, administrado y monitoreado localmente.
                    </p>
                  </div>

                  {/* Descargar PDF Button - Hidden dynamically on canvas/PDF */}
                  <div className="flex flex-col gap-2 shrink-0" data-html2canvas-ignore="true">
                    <button
                      onClick={downloadPDFReport}
                      disabled={isDownloading}
                      className="flex items-center justify-center gap-2 px-6 py-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer font-sans"
                    >
                      {isDownloading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Generando PDF...
                        </>
                      ) : (
                        <>
                          <FileDown className="w-4 h-4" />
                          Exportar Informe (PDF)
                        </>
                      )}
                    </button>
                    <p className="text-[9px] text-slate-400 font-bold tracking-tight uppercase text-center">Optimizado para entrega formal</p>
                  </div>
                </div>
              </div>

              {/* Section A: Estrategia Global + Matriz — layout full-width vertical */}
              <section className="space-y-6">

                {/* ── Estrategia Global Asignada — ancho completo ── */}
                <div
                  className={`p-6 md:p-8 rounded-3xl border-2 shadow-sm ${results.quadrantColor} break-inside-avoid`}
                  style={{ breakInside: 'avoid' }}
                >
                  {/* Fila superior: título + KPI scores + badge corte */}
                  <div className="flex flex-col lg:flex-row lg:items-center gap-5 pb-5 border-b border-black/10 mb-5">
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#5A5A40]/75">
                        Estrategia Global Asignada
                      </span>
                      <h2 className="text-3xl md:text-4xl font-serif font-bold mt-1 leading-none uppercase">
                        {results.quadrantName}
                      </h2>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 flex-wrap">
                      <div className="bg-white/50 rounded-2xl px-5 py-3 border border-black/8 text-center">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">
                          Capacidad Humana (Eje X)
                        </p>
                        <p className="text-3xl font-serif font-bold leading-none mt-0.5">
                          {results.avgX.toFixed(2)}
                        </p>
                      </div>
                      <div className="bg-white/50 rounded-2xl px-5 py-3 border border-black/8 text-center">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500 whitespace-nowrap">
                          Infraestructura (Eje Y)
                        </p>
                        <p className="text-3xl font-serif font-bold leading-none mt-0.5">
                          {results.avgY.toFixed(2)}
                        </p>
                      </div>
                      <span className="inline-block px-3 py-1.5 rounded-full border border-[#5A5A40]/30 text-[10px] font-extrabold uppercase bg-white/60">
                        Corte: 3.5
                      </span>
                    </div>
                  </div>

                  {/* Diagnóstico + Acción + Estrategia */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-natural-accent" /> Diagnóstico Estratégico
                      </h4>
                      <p className="text-xs md:text-sm leading-relaxed font-normal text-slate-800 bg-white/40 p-4 rounded-xl border border-black/5 italic">
                        "{renderMarkdown(results.proposal.diagnosis)}"
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white/50 p-4 rounded-xl border border-black/5">
                        <h4 className="text-[10px] font-bold uppercase tracking-widest text-rose-900 mb-1.5">
                          ⚡ Acciones Inmediatas
                        </h4>
                        <ol className="space-y-2">
                          {results.proposal.immediateActions.map((action, i) => (
                            <li key={i} className="flex items-start gap-2 text-[11px] font-medium text-slate-800 leading-relaxed">
                              <span className="font-black text-rose-600 shrink-0 mt-0.5 tabular-nums">{i + 1}.</span>
                              <span>{renderMarkdown(action)}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                      <div className="bg-white/50 p-4 rounded-xl border border-black/5">
                        <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40] mb-1.5">
                          → Estrategia de Mitigación
                        </h4>
                        <p className="text-[11px] font-medium leading-relaxed text-slate-800">
                          {renderMarkdown(results.proposal.strategy)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Matriz de Decisión 2×2 — ancho completo, diseño amplio ── */}
                <div
                  className="bg-white rounded-3xl border border-natural-border shadow-sm break-inside-avoid matriz-decision-card"
                  style={{ breakInside: 'avoid' }}
                >
                  {/* Header con scores integrados */}
                  <div className="px-8 pt-7 pb-5 border-b border-natural-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">
                        MAPA DE POSICIONAMIENTO EN 2D
                      </span>
                      <h3 className="text-xl font-serif font-bold text-natural-text uppercase mt-0.5">
                        Matriz de Decisión
                      </h3>
                    </div>
                    <div className="flex gap-3 shrink-0">
                      <div className="bg-slate-50 rounded-xl px-5 py-3 border border-natural-border text-center">
                        <p className="text-2xl font-bold text-natural-text font-mono leading-none">
                          {results.avgX.toFixed(2)}
                        </p>
                        <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                          Capacidad Humana (X)
                        </p>
                      </div>
                      <div className="bg-slate-50 rounded-xl px-5 py-3 border border-natural-border text-center">
                        <p className="text-2xl font-bold text-natural-text font-mono leading-none">
                          {results.avgY.toFixed(2)}
                        </p>
                        <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                          Infraestructura (Y)
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Cuerpo de la matriz */}
                  <div className="p-6 md:p-8">
                    <div className="max-w-2xl mx-auto flex items-stretch gap-4">

                      {/* Eje Y — etiqueta vertical */}
                      <div className="flex flex-col items-center justify-between py-2 shrink-0 w-7">
                        <span className="text-[9px] font-bold text-slate-400 font-mono leading-none">5.0</span>
                        <span
                          className="text-[9px] font-bold text-slate-500 uppercase tracking-widest"
                          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                        >
                          Infraestructura (Eje Y)
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 font-mono leading-none">1.0</span>
                      </div>

                      {/* Grid + eje X */}
                      <div className="flex-1 flex flex-col gap-2">

                        {/* Cuadrícula 2×2 — umbrales reales al 62.5 % */}
                        <div
                          className="relative rounded-2xl overflow-hidden border border-slate-200 w-full shadow-inner matriz-decision-grid"
                          style={{
                            aspectRatio: '1 / 1',
                            display: 'grid',
                            gridTemplateColumns: '62.5% 37.5%',
                            gridTemplateRows: '37.5% 62.5%',
                          }}
                        >
                          {/* Líneas de umbral */}
                          <div
                            className="absolute inset-x-0 h-px bg-slate-300 z-10 pointer-events-none"
                            style={{ top: '37.5%' }}
                          />
                          <div
                            className="absolute inset-y-0 w-px bg-slate-300 z-10 pointer-events-none"
                            style={{ left: '62.5%' }}
                          />

                          {/* Q1 · Arriba-Izq — PILOTO ACOTADO + FORMACIÓN (B bajo / C alto) */}
                          <div
                            className={`flex flex-col items-center justify-center gap-2 p-4 text-center transition-all ${
                              acotadoFormacionActive ? 'bg-blue-50' : 'bg-slate-50 opacity-40'
                            }`}
                            style={acotadoFormacionActive ? { outline: '2px solid #60a5fa', outlineOffset: '-2px' } : {}}
                          >
                            <span className={`text-xs font-extrabold uppercase tracking-tight leading-snug ${acotadoFormacionActive ? 'text-blue-900' : 'text-slate-500'}`}>
                              PILOTO<br />ACOTADO + FORMACIÓN
                            </span>
                            {acotadoFormacionActive && (
                              <span className="text-[9px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                ● Activo
                              </span>
                            )}
                          </div>

                          {/* Q2 · Arriba-Der — PILOTO ESTÁNDAR AMPLIADO */}
                          <div
                            className={`flex flex-col items-center justify-center gap-2 p-4 text-center transition-all ${
                              estandarActive ? 'bg-emerald-50' : 'bg-slate-50 opacity-40'
                            }`}
                            style={estandarActive ? { outline: '2px solid #34d399', outlineOffset: '-2px' } : {}}
                          >
                            <span className={`text-xs font-extrabold uppercase tracking-tight leading-snug ${estandarActive ? 'text-emerald-900' : 'text-slate-500'}`}>
                              ESTÁNDAR<br />AMPLIADO
                            </span>
                            {estandarActive && (
                              <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                ● Activo
                              </span>
                            )}
                          </div>

                          {/* Q3 · Abajo-Izq — NO INICIAR (FASE 0) */}
                          <div
                            className={`flex flex-col items-center justify-center gap-2 p-4 text-center transition-all ${
                              fase0Active ? 'bg-rose-50' : 'bg-slate-50 opacity-40'
                            }`}
                            style={fase0Active ? { outline: '2px solid #fb7185', outlineOffset: '-2px' } : {}}
                          >
                            <span className={`text-xs font-extrabold uppercase tracking-tight leading-snug ${fase0Active ? 'text-rose-900' : 'text-slate-500'}`}>
                              NO INICIAR<br />(FASE 0)
                            </span>
                            {fase0Active && (
                              <span className="text-[9px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                ● Activo
                              </span>
                            )}
                          </div>

                          {/* Q4 · Abajo-Der — PILOTO CONDICIONADO (B alto / C bajo) */}
                          <div
                            className={`flex flex-col items-center justify-center gap-2 p-4 text-center transition-all ${
                              condicionadoActive ? 'bg-amber-50' : 'bg-slate-50 opacity-40'
                            }`}
                            style={condicionadoActive ? { outline: '2px solid #f59e0b', outlineOffset: '-2px' } : {}}
                          >
                            <span className={`text-xs font-extrabold uppercase tracking-tight leading-snug ${condicionadoActive ? 'text-amber-900' : 'text-slate-500'}`}>
                              PILOTO<br />CONDICIONADO
                            </span>
                            {condicionadoActive && (
                              <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                                ● Activo
                              </span>
                            )}
                          </div>

                          {/* Marcador de posición — ubicado matemáticamente en escala 1–5 */}
                          <div
                            className="absolute z-20 w-5 h-5 rounded-full bg-white pointer-events-none"
                            style={{
                              left: `${dotX}%`,
                              bottom: `${dotY}%`,
                              transform: 'translate(-50%, 50%)',
                              border: '3px solid #1e293b',
                              boxShadow: '0 2px 12px rgba(0,0,0,0.4)',
                            }}
                          />
                        </div>

                        {/* Etiqueta eje X */}
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[9px] font-bold text-slate-400 font-mono">1.0</span>
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                            Capacidad Humana (Eje X)
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 font-mono">5.0</span>
                        </div>
                        {/* Threshold caption */}
                        <p className="text-center text-[8px] text-natural-accent font-bold uppercase tracking-widest mt-0.5">
                          Umbral de corte: 3.5 en ambos ejes · La línea divide Alto (≥ 3.5) de Bajo (&lt; 3.5)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

              </section>

              {/* Section B: Radiografía de Ítems Críticos (Fortalezas, Riesgos & Debilidades) */}
              <section className="bg-white rounded-3xl border border-natural-border p-6 md:p-8 shadow-sm space-y-8 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                <div className="border-b border-natural-border pb-4">
                  <span className="text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">NÚCLEO ANALÍTICO PERSONALIZADO</span>
                  <h2 className="text-2xl font-serif font-bold text-natural-text uppercase mt-0.5">Radiografía de Ítems Críticos</h2>
                  <p className="text-xs text-slate-500 mt-1">Semaforización detallada por variable cerrada para identificar aceleradores o frenos del piloto de planeación y diseño pedagógico.</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                  
                  {/* Strengths Card List (4 or 5) */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-2 bg-emerald-50/50 p-3 rounded-lg border-emerald-100">
                      <span className="flex items-center gap-2 text-emerald-900 font-bold text-sm font-sans">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Fortalezas Encontradas ({results.strengths.length})
                      </span>
                      <span className="text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-sans">Impulsores</span>
                    </div>
                    <p className="text-[11px] text-slate-500 italic pb-1 font-serif">
                      Estos aspectos representan un capital de readiness clave que facilitará de forma directa la implementación y el éxito del piloto en planeación de clases y diseño de recursos didácticos.
                    </p>

                    <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                      {results.strengths.length === 0 ? (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-400">
                          No se registraron fortalezas consolidadas (puntajes de 4 o 5) en el diagnóstico actual.
                        </div>
                      ) : (
                        results.strengths.map(item => (
                          <div key={item.id} className="p-3 bg-emerald-50/35 border border-emerald-100 rounded-xl hover:bg-emerald-50/60 transition-all text-xs">
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <span className="text-[8px] font-extrabold font-mono text-emerald-700 bg-emerald-100/50 px-1.5 py-0.5 rounded uppercase">Pregunta {item.id}</span>
                                <p className="text-xs font-bold text-slate-800 leading-normal">{item.text}</p>
                                <p className="text-[10px] text-slate-450 font-serif italic">{item.subTitle}</p>
                              </div>
                              <span className="w-7 h-7 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-sm font-mono">
                                {item.val}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Weaknesses Card List (1 or 2) */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-2 bg-rose-50/50 p-3 rounded-lg border-rose-100">
                      <span className="flex items-center gap-2 text-rose-900 font-bold text-sm font-sans">
                        <ShieldAlert className="w-4 h-4 text-rose-600" />
                        Debilidades y Fricciones Estructurales ({results.weaknesses.length})
                      </span>
                      <span className="text-[9px] font-extrabold uppercase bg-rose-100 text-rose-800 px-2.5 py-0.5 rounded-full font-sans">Cuellos de Botella</span>
                    </div>
                    <p className="text-[11px] text-slate-500 italic pb-1 font-serif">
                      Atención obligatoria: Se identifican cuellos de botella y vulnerabilidades que actúan como freno actual del piloto de planeación. Deben mitigarse de forma prioritaria.
                    </p>

                    <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                      {results.weaknesses.length === 0 ? (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-400">
                          ¡Excelente! No se configuraron debilidades críticas o frenos severos (puntajes de 1 o 2).
                        </div>
                      ) : (
                        results.weaknesses.map(item => (
                          <div key={item.id} className="p-3 bg-rose-50/35 border border-rose-100 rounded-xl hover:bg-rose-50/60 transition-all text-xs">
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <span className="text-[8px] font-extrabold font-mono text-rose-700 bg-rose-100/50 px-1.5 py-0.5 rounded uppercase">Pregunta {item.id}</span>
                                <p className="text-xs font-bold text-slate-800 leading-normal">{item.text}</p>
                                <p className="text-[10px] text-slate-450 font-serif italic">{item.subTitle}</p>
                              </div>
                              <span className="w-7 h-7 bg-rose-600 text-white rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-sm font-mono">
                                {item.val}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>

                {/* Moderation section display */}
                {results.moderation.length > 0 && (
                  <div className="border-t border-natural-border pt-6 mt-4 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-805 uppercase tracking-wide bg-amber-50 inline-flex px-3 py-1.5 rounded-lg border border-amber-100 font-sans">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Atención de Interés - Elementos en Progreso ({results.moderation.length})
                    </span>
                    <p className="text-xs text-slate-500 mt-2 font-sans">
                      Puntajes primarios intermedios (3) que representan riesgos moderados actuales de sobrecarga o subutilización, exigiendo monitoreo y control preventivo institucional.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                      {results.moderation.map(item => (
                        <div key={item.id} className="p-3 bg-amber-50/30 border border-amber-100 rounded-xl text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] font-bold font-mono text-amber-800 uppercase">Pregunta {item.id}</span>
                            <span className="font-bold text-amber-850 bg-amber-100 px-1.5 py-0.5 rounded text-[10px] font-mono">{item.val}</span>
                          </div>
                          <p className="font-medium text-slate-700 leading-normal">{item.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Section C: Desglose Específico y Acciones Dirigidas por Subbloque */}
              <section className="bg-white rounded-3xl border border-natural-border p-6 md:p-8 shadow-sm space-y-8 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                <div className="border-b border-natural-border pb-4">
                  <span className="text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">DESGLOSE ANALÍTICO POR SUBBLOQUE</span>
                  <h2 className="text-2xl font-serif font-bold text-natural-text uppercase mt-0.5">Acciones Dirigidas y Alertas de Subbloque</h2>
                  <p className="text-xs text-slate-500 mt-1">Validación exhaustiva de los promedios específicos por componente temático frente al umbral de 3.5.</p>
                </div>

                {/* Grid of All subblocks with their status bar */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {results.subblockAvgs.map(item => {
                    const isUnder = item.avg < threshold;
                    return (
                      <div key={item.id} className={`p-4 border rounded-2xl flex flex-col justify-between space-y-4 bg-slate-50/40 border-natural-border`}>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] uppercase font-bold text-[#8a8a7e]">Subbloque {item.code}</span>
                            <span className={`inline-block w-2.5 h-2.5 rounded-full ${isUnder ? "bg-rose-500" : "bg-emerald-500"}`} />
                          </div>
                          <h4 className="font-bold text-xs text-slate-800 leading-tight">{item.name}</h4>
                        </div>

                        <div className="space-y-1.5 text-left">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-450 font-medium">Nota Promedio</span>
                            <span className={`font-bold ${isUnder ? "text-rose-600" : "text-emerald-700"}`}>{item.avg.toFixed(2)}</span>
                          </div>
                          {/* Visual Mini Progress score bar */}
                          <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${isUnder ? "bg-rose-500" : "bg-emerald-600"}`} 
                              style={{ width: `${(item.avg / 5) * 100}%` }} 
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Dynamic Warnings / Callouts for averages under 3.5 */}
                <div className="pt-4 space-y-4">
                  <h3 className="text-sm font-bold uppercase text-[#5A5A40] tracking-wide font-serif mb-2">Recomendaciones Hiper-específicas de Mitigación</h3>
                  
                  {results.warnings.length === 0 ? (
                    <div className="p-6 bg-emerald-50/50 border border-emerald-200 rounded-2xl flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-emerald-950 uppercase">¡Diagnóstico Limpio de Alertas Críticas!</h4>
                        <p className="text-xs text-emerald-800 mt-1">Todos los subbloques se encuentran balanceados y por encima del umbral de readiness (3.5). Las variables están óptimamente dispuestas para desplegar el piloto.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {results.warnings.map((warn, i) => (
                        <div key={i} className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 flex gap-4 items-start relative hover:bg-rose-50 transition-colors">
                          <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center text-rose-700 shrink-0 mt-0.5 font-bold text-xs font-mono">
                            ⚠️
                          </div>
                          <div className="space-y-1">
                            <span className="text-[8px] font-extrabold uppercase text-rose-800 bg-rose-100 px-2 py-0.5 rounded tracking-widest font-mono">ALERTA SUBBLOQUE {warn.sub}</span>
                            <h4 className="font-bold text-xs text-slate-800 font-serif leading-snug">{warn.title}</h4>
                            <p className="text-xs text-slate-600 leading-relaxed font-normal pt-1">{warn.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Section D: Panel Cualitativo y Contexto (Sustento Cualitativo) */}
              <section className="bg-white rounded-3xl border border-natural-border p-6 md:p-8 shadow-sm space-y-6 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                <div className="border-b border-natural-border pb-4">
                  <span className="text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">PERSPECTIVA CUALITATIVA</span>
                  <h2 className="text-2xl font-serif font-bold text-natural-text uppercase mt-0.5">Sustento Cualitativo Cruzado</h2>
                  <p className="text-xs text-slate-500 mt-1">Respuestas cualitativas abiertas ingresadas por el usuario para análisis manual interpretativo.</p>
                </div>

                <div className="space-y-6 divide-y divide-natural-border/30">
                  {BLOCKS.map(block => {
                    // Get all open-questions for this block that have been filled
                    const openQuestions: any[] = [];
                    block.subsections.forEach(sub => {
                      sub.questions.forEach(q => {
                        if (q.type === 'text') {
                          openQuestions.push({
                            id: q.id,
                            text: q.text,
                            subTitle: sub.title,
                            answer: responses[q.id]
                          });
                        }
                      });
                    });

                    return (
                      <div key={block.id} className="pt-6 first:pt-0 space-y-4 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                        <h3 className="text-xs font-extrabold text-natural-accent uppercase tracking-widest flex items-center gap-2 font-sans">
                          <FileText className="w-3.5 h-3.5" />
                          Comentarios del {block.title}
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {openQuestions.map(q => (
                            <div key={q.id} className="p-4 bg-[#fdfdfb] border border-natural-border/60 rounded-xl space-y-2 flex flex-col justify-between">
                              <div className="space-y-1">
                                <span className="text-[8px] font-bold uppercase tracking-widest text-[#8a8a7e] font-mono">Pregunta abierta {q.id}</span>
                                <p className="text-xs font-bold text-slate-700 leading-normal">{q.text}</p>
                              </div>
                              <div className="bg-natural-bg/30 p-3 rounded-lg border border-natural-border/35 italic text-xs text-slate-600 leading-relaxed font-serif relative">
                                <span className="text-xs text-natural-accent font-serif font-extrabold mr-1">“</span>
                                {q.answer ? q.answer : "Sin comentarios ni observaciones registradas."}
                                <span className="text-xs text-natural-accent font-serif font-extrabold ml-1">”</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Section E: Complete Questionnaire Audit Log (Required printable deliverable) */}
              <section className="bg-white rounded-3xl border border-natural-border p-6 md:p-8 shadow-sm space-y-8 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                <div className="border-b border-natural-border pb-4">
                  <span className="text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">TRANSMISIÓN DE PREGUNTAS COMPLETA</span>
                  <h2 className="text-2xl font-serif font-bold text-natural-text uppercase mt-0.5">Anexo: Cuestionario Completo y Calificaciones</h2>
                  <p className="text-xs text-slate-500 mt-1">Glosario metódico que detalla todas las preguntas y respuestas aplicadas para derivar este índice de madurez.</p>
                </div>

                <div className="space-y-8">
                  {BLOCKS.map(block => (
                    <div key={block.id} className="space-y-4 break-inside-avoid" style={{ breakInside: 'avoid' }}>
                      <h3 className="text-xs font-extrabold text-natural-text bg-[#efefe9] p-2 rounded uppercase tracking-wider">
                        {block.title}
                      </h3>
                      
                      <div className="divide-y divide-slate-100 divide-dashed min-w-full">
                        {block.subsections.map(sub => (
                          <div key={sub.id} className="py-3 space-y-2">
                            <h4 className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                              {sub.title}
                            </h4>
                            
                            <div className="space-y-3">
                              {sub.questions.map(q => {
                                const val = responses[q.id];
                                
                                return (
                                  <div key={q.id} className="flex flex-col sm:flex-row sm:items-start justify-between py-2 text-xs border-b border-slate-100/50">
                                    <div className="space-y-1 flex-1 pr-4">
                                      <p className="font-medium text-slate-800 leading-normal">
                                        <span className="text-slate-450 font-bold mr-1.5 font-mono">{q.id}.</span>
                                        {q.text}
                                      </p>
                                      {q.type !== 'scale' && val && (
                                        <div className="mt-1.5 ml-5 bg-natural-bg/30 p-2.5 rounded-lg border border-natural-border/30 italic text-[10px] text-slate-650 leading-relaxed font-serif whitespace-pre-wrap break-words">
                                          “{val}”
                                        </div>
                                      )}
                                      {q.type !== 'scale' && !val && (
                                        <p className="mt-1 ml-5 text-[10px] text-slate-400 italic">Sin comentarios registrados</p>
                                      )}
                                    </div>
                                    
                                    {q.type === 'scale' && (
                                      <div className="shrink-0 text-right mt-1 sm:mt-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[9px] font-mono text-slate-400 italic">
                                            {q.scaleType === 'B' 
                                              ? SCALES.B.find(o => o.value === Number(val))?.label || "Sin respuesta"
                                              : SCALES.A.find(o => o.value === Number(val))?.label || "Sin respuesta"
                                            }
                                          </span>
                                          <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold font-mono text-[10px] ${
                                            Number(val) >= 4 
                                              ? "bg-emerald-100 text-emerald-800"
                                              : Number(val) === 3
                                              ? "bg-amber-100 text-amber-800"
                                              : val ? "bg-rose-100 text-rose-800"
                                              : "bg-slate-100 text-slate-400"
                                          }`}>
                                            {val || "-"}
                                          </span>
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
                    </div>
                  ))}
                </div>
              </section>

              {/* Cover/Footer print sign-off */}
              <div className="hidden print:block border-t border-slate-350 p-6 text-center text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest">
                <div>Foco Hub • Diagnóstico de Madurez IA</div>
                <div>© 2026 FOCO HUB — TODOS LOS DERECHOS RESERVADOS</div>
              </div>

            </div>
          </main>
        </div>

        {/* Bottom Footer - Hidden on Print */}
        <footer className="h-12 bg-natural-nav border-t border-natural-border px-8 flex items-center justify-between text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest shrink-0 non-printable">
          <div>Foco Hub · Diagnóstico de Madurez en IA</div>
          <div>© 2026 FOCO HUB</div>
        </footer>
      </div>
    );
  }

  // Questionnaire In-Progress View
  return (
    <div className="min-h-screen bg-natural-bg flex flex-col text-natural-text font-sans">
      
      {/* Header with progress */}
      <header className="h-20 bg-white border-b border-natural-border flex items-center justify-between px-6 md:px-8 shrink-0 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-natural-accent rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-sm">F</div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-natural-text uppercase leading-none mb-1">FOCO HUB</h1>
            <p className="text-[9px] text-[#8a8a7e] uppercase tracking-widest font-bold">Claridad estratégica para la evolución educativa.</p>
          </div>
        </div>
        <div className="hidden md:flex flex-col items-end gap-1 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-natural-accent uppercase tracking-wider">Avance del Diagnóstico: {progress}%</span>
            <div className="w-48 h-1.5 bg-[#e5e5dc] rounded-full overflow-hidden">
              <motion.div 
                className="bg-natural-accent h-full"
                animate={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Questionnaire Container Layout */}
      <div className="max-w-[1400px] mx-auto w-full flex-1 flex flex-col md:flex-row overflow-hidden bg-white md:bg-transparent">
        
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-72 bg-natural-nav border-r border-natural-border flex flex-col shrink-0 overflow-y-auto">
          <div className="p-6 pb-4 border-b border-natural-border/30">
            <div className="text-[10px] font-extrabold text-[#8a8a7e] uppercase tracking-wider mb-2">Dimensiones de Madurez</div>
            <p className="text-[11px] text-slate-500 leading-normal">Haga clic para saltar libremente entre los bloques del formulario.</p>
          </div>

          <nav className="flex-1 py-4 space-y-1">
            {BLOCKS.map((block, idx) => (
              <button
                key={block.id}
                onClick={() => {
                  setActiveBlockIndex(idx);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full text-left py-4 px-6 flex flex-col transition-all group relative border-b border-natural-border/10 ${
                  activeBlockIndex === idx 
                  ? "tab-active bg-natural-accent text-white" 
                  : "tab-inactive hover:bg-natural-accent/5 text-slate-700"
                }`}
              >
                <span className={`text-[9px] font-bold uppercase tracking-wider mb-1 ${activeBlockIndex === idx ? "text-white/85" : "text-slate-400 group-hover:text-natural-accent"}`}>
                  Módulo {block.id === 'BARRERAS' ? 'D' : block.id}
                </span>
                <span className="font-bold text-xs leading-snug">{block.title}</span>
                {activeBlockIndex === idx && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-full bg-natural-accent shadow-[0_0_10px_rgba(90,90,64,0.5)]" />
                )}
              </button>
            ))}
          </nav>

          {/* Past Evaluations Diagnostics Mini-Card inside Sidebar */}
          {history.length > 0 && (
            <div className="mx-4 my-2 p-3 bg-[#eaeaef]/30 rounded-xl border border-natural-border/30 text-left">
              <span className="text-[8px] font-extrabold uppercase text-[#8a8a7e] tracking-widest block mb-2">Evaluaciones Guardadas ({history.length})</span>
              <div className="space-y-1.5 max-h-[140px] overflow-y-auto">
                {history.map(item => (
                  <div key={item.id} className="flex items-center justify-between gap-2 p-1.5 rounded-lg border border-[#fafaf6]/20 bg-white/60 hover:bg-white text-xs">
                    <button
                      onClick={() => loadDiagnosticFromHistory(item)}
                      className="text-left font-bold text-slate-805 text-[9px] uppercase truncate flex-1 leading-normal"
                    >
                      {item.clientName}
                    </button>
                    <button
                      onClick={() => deleteFromHistory(item.id, item.clientName)}
                      className="p-1 hover:bg-rose-50 hover:text-rose-650 rounded text-slate-400 transition-colors"
                      title="Eliminar registro"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Score Preview — real-time B/C averages as user fills in responses */}
          {(() => {
            const blockBIds = [1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 14, 15, 16];
            const blockCIds = [18, 19, 20, 22, 23, 24, 26, 27, 28, 30, 31, 32];
            const answeredB = blockBIds.filter(id => responses[id] !== undefined && responses[id] !== '');
            const answeredC = blockCIds.filter(id => responses[id] !== undefined && responses[id] !== '');
            const partialAvgB = answeredB.length > 0
              ? answeredB.reduce((acc, id) => acc + Number(responses[id]), 0) / answeredB.length
              : null;
            const partialAvgC = answeredC.length > 0
              ? answeredC.reduce((acc, id) => acc + Number(responses[id]), 0) / answeredC.length
              : null;
            const threshold = 3.5;
            return (
              <div className="mx-4 mb-2 p-4 bg-white border border-natural-border rounded-xl space-y-3 shadow-xs">
                <span className="text-[8px] font-extrabold uppercase tracking-widest text-[#8a8a7e] block">
                  Puntaje en Tiempo Real
                </span>
                {[
                  { label: 'Dim. B — Capacidad', answered: answeredB.length, total: 13, avg: partialAvgB },
                  { label: 'Dim. C — Infraestructura', answered: answeredC.length, total: 12, avg: partialAvgC },
                ].map(({ label, answered, total, avg }) => {
                  const isAbove = avg !== null && avg >= threshold;
                  const isBelow = avg !== null && avg < threshold;
                  return (
                    <div key={label} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold text-slate-600 uppercase tracking-tight">{label}</span>
                        <span className={`text-[10px] font-black font-mono ${isAbove ? 'text-emerald-700' : isBelow ? 'text-rose-600' : 'text-slate-400'}`}>
                          {avg !== null ? avg.toFixed(2) : '–'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden relative">
                        {avg !== null && (
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${isAbove ? 'bg-emerald-500' : 'bg-rose-400'}`}
                            style={{ width: `${((avg - 1) / 4) * 100}%` }}
                          />
                        )}
                        {/* threshold marker at 62.5% */}
                        <div className="absolute top-0 bottom-0 w-px bg-slate-400" style={{ left: '62.5%' }} />
                      </div>
                      <p className="text-[8px] text-slate-400 font-mono">{answered}/{total} preguntas respondidas</p>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* Scale Legend Card inside Sidebar */}
          <div className="p-6 mt-auto border-t border-natural-border/50 bg-[#eaeaef]/20">
             <div className="p-4 bg-white border border-natural-border rounded-xl text-[10px] text-natural-accent leading-relaxed shadow-xs">
               <strong className="block mb-1 font-extrabold uppercase text-[9px] tracking-wider text-[#5A5A40]">
                 {activeBlockIndex === 2 ? "Escala de Impacto" : "Escala de Madurez"}
               </strong>
               <div className="space-y-1.5 mt-2 divide-y divide-slate-100">
                 {activeBlockIndex === 2 
                   ? SCALES.B.map(s => (
                       <div key={s.value} className="flex gap-2 items-center pt-1 first:pt-0">
                         <span className="font-mono font-bold bg-[#efefe9] px-1 rounded">{s.value}</span>
                         <span className="text-slate-500">{s.label}</span>
                       </div>
                     ))
                   : SCALES.A.map(s => (
                       <div key={s.value} className="flex gap-2 items-center pt-1 first:pt-0">
                         <span className="font-mono font-bold bg-[#efefe9] px-1 rounded">{s.value}</span>
                         <span className="text-slate-500">{s.label}</span>
                       </div>
                     ))
                 }
               </div>
             </div>
             
             <button 
              onClick={startNewDiagnostic}
              className="mt-4 flex items-center justify-center gap-2 py-3 rounded-xl border border-[#4a4a35] bg-[#4a4a35] text-white shadow-xs hover:opacity-95 transition-all text-[10px] font-bold uppercase tracking-wider w-full cursor-pointer"
             >
              + Iniciar Nuevo Diagnóstico
             </button>

             <button 
              onClick={resetAll}
              className="mt-2 flex items-center justify-center gap-2 py-3 rounded-xl border border-natural-border/50 bg-white shadow-xs text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all text-[10px] font-bold uppercase tracking-wider w-full"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar Borrador
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 bg-white flex flex-col overflow-hidden shadow-inner">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBlock.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              {/* Questionnaire Form */}
              <div className="flex-1 p-6 md:p-10 overflow-y-auto">
                <div className="mb-8 border-b border-slate-100 pb-5">
                  <div className="inline-flex gap-2 items-center bg-[#efefe9] px-3 py-1 rounded text-[9px] font-black tracking-widest text-[#5A5A40] uppercase mb-2">
                    MÓDULO {activeBlock.id === 'BARRERAS' ? 'D' : activeBlock.id} · FOCO HUB
                  </div>
                  <h2 className="font-serif text-3xl text-natural-text mb-2 font-bold uppercase">
                    {activeBlock.title}
                  </h2>
                  <p className="text-xs text-slate-500 italic">
                    {activeBlockIndex === 0
                      ? "Evalúa el liderazgo, las capacidades del equipo, la cultura de innovación y los recursos disponibles para sostener un piloto de IA de 4–6 semanas."
                      : activeBlockIndex === 1
                      ? "Evalúa el ecosistema tecnológico actual, las prácticas de uso digital e IA, las condiciones técnicas mínimas y la capacidad de monitoreo de tu unidad."
                      : "Evalúa el peso real de las barreras que podrían frenar el piloto y los facilitadores que pueden potenciarlo en tu contexto institucional específico."
                    }
                  </p>
                </div>

                {/* Contextual guide — only visible in the Barreras block */}
                {activeBlockIndex === 2 && (
                  <div className="mb-6 p-4 rounded-xl border border-slate-200 bg-slate-50 flex gap-3 items-start">
                    <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-600 leading-relaxed">
                      <strong className="text-slate-800 block mb-1">¿Qué estás calificando?</strong>
                      El <strong>impacto</strong> de cada factor en tu contexto actual. La escala va de{" "}
                      <em>Sin impacto (1)</em> a <em>Determinante (5)</em>.{" "}
                      Para las <span className="font-bold text-rose-700">⚠ Barreras</span>, una calificación alta significa que ese obstáculo es severo y puede bloquear el piloto.{" "}
                      Para los <span className="font-bold text-emerald-700">✓ Facilitadores</span>, una calificación alta significa que ese elemento juega fuertemente a tu favor.
                    </div>
                  </div>
                )}

                <div className="space-y-12 max-w-4xl pb-10">
                  {activeBlock.subsections.map((sub) => (
                    <div key={sub.id} className="space-y-6">
                      <div className="flex items-center gap-3">
                        <h3 className="font-serif text-base font-bold text-natural-accent shrink-0 uppercase tracking-wide">
                          {sub.title}
                        </h3>
                        <div className="h-px bg-natural-border grow" />
                      </div>

                      <div className="grid grid-cols-1 gap-8">
                        {sub.questions.map((q) => {
                          const classificationData = (() => {
                            if (q.type !== 'scale') return null;
                            const val = responses[q.id];
                            if (val === undefined || val === "") return null;
                            const numVal = Number(val);

                            // Barriers: high score = big problem → invert colour logic
                            if (q.impact === 'barrier') {
                              if (numVal >= 4) return { text: "Obstáculo Crítico", bg: "bg-rose-50 text-rose-700 border-rose-200" };
                              if (numVal === 3) return { text: "Riesgo Moderado", bg: "bg-amber-50 text-amber-700 border-amber-200" };
                              return { text: "Riesgo Bajo", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
                            }
                            // Facilitators & standard blocks: high score = strength
                            if (numVal === 1 || numVal === 2) return { text: "Freno / Fricción Crítica", bg: "bg-rose-50 text-rose-700 border-rose-200" };
                            if (numVal === 3) return { text: "Riesgo Moderado / En Progreso", bg: "bg-amber-50 text-amber-700 border-amber-200" };
                            return { text: q.impact === 'facilitator' ? "Facilitador Fuerte" : "Impulsor / Fortaleza Consolidada", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
                          })();

                          return (
                            <div key={q.id} className="p-4 rounded-xl border border-transparent hover:bg-[#fafaf6]/65 hover:border-natural-border/30 transition-all flex flex-col gap-3">
                              <div className="flex gap-2 items-start justify-between">
                                <div className="flex items-start gap-2 flex-1">
                                  {/* Barrier / Facilitator type badge */}
                                  {q.impact === 'barrier' && (
                                    <span className="shrink-0 mt-0.5 inline-flex items-center gap-0.5 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border bg-rose-50 text-rose-700 border-rose-200 tracking-tight">
                                      ⚠ Barrera
                                    </span>
                                  )}
                                  {q.impact === 'facilitator' && (
                                    <span className="shrink-0 mt-0.5 inline-flex items-center gap-0.5 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border bg-emerald-50 text-emerald-700 border-emerald-200 tracking-tight">
                                      ✓ Facilitador
                                    </span>
                                  )}
                                  <p className="text-sm font-bold text-slate-800 leading-relaxed max-w-3xl">
                                    {q.id}. {q.text}
                                  </p>
                                </div>
                                {classificationData && (
                                  <span className={`inline-block text-[8px] font-black uppercase px-2 py-0.5 rounded border tracking-tight ${classificationData.bg} shrink-0`}>
                                    {classificationData.text}
                                  </span>
                                )}
                              </div>

                              {q.type === 'scale' ? (
                                <div className="flex flex-wrap gap-3 pt-1">
                                  {SCALES[q.scaleType as keyof typeof SCALES].map((option) => (
                                    <div key={option.value} className="flex flex-col items-center gap-1.5 group">
                                      <button
                                        onClick={() => handleResponse(q.id, option.value)}
                                        className={`scale-btn  ${responses[q.id] === option.value ? "scale-btn-active" : "bg-white"}`}
                                      >
                                        {option.value}
                                      </button>
                                      <span className={`text-[8px] tracking-tighter uppercase whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity font-extrabold max-w-[80px] text-center ${responses[q.id] === option.value ? "opacity-100 text-natural-accent font-bold" : "text-slate-400"}`}>
                                        {option.label}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <textarea 
                                  value={responses[q.id] || ""}
                                  onChange={(e) => handleResponse(q.id, e.target.value)}
                                  placeholder="Escriba aquí sus observaciones e interpretaciones cualitativas para el sustento cruzado..."
                                  className="input-area focus:bg-white"
                                  rows={3}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Navigation Action Footer within Main Area (Fixed Bottom) */}
              <div className="p-6 md:p-8 border-t border-natural-border bg-natural-bg/10 flex items-center justify-between shrink-0">
                <div className="flex gap-3">
                  <button 
                    disabled={activeBlockIndex === 0}
                    onClick={() => {
                      setActiveBlockIndex(activeBlockIndex - 1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-natural-border bg-white text-natural-accent hover:bg-natural-nav disabled:opacity-30 transition-all font-bold text-xs uppercase tracking-wider"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Anterior
                  </button>
                  <button 
                    disabled={activeBlockIndex === BLOCKS.length - 1}
                    onClick={() => {
                      setActiveBlockIndex(activeBlockIndex + 1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-natural-border bg-white text-natural-accent hover:bg-natural-nav disabled:opacity-30 transition-all font-bold text-xs uppercase tracking-wider"
                  >
                    Siguiente
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {activeBlockIndex === BLOCKS.length - 1 ? (
                  <button 
                    onClick={() => {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                      handleFinalizeClick();
                    }}
                    className="bg-natural-accent text-white px-8 py-3 rounded-xl font-bold text-xs hover:opacity-95 transition-opacity shadow-md shadow-natural-accent/15 border border-natural-accent/10 uppercase tracking-widest cursor-pointer"
                  >
                    🚀 FINALIZAR DIAGNÓSTICO
                  </button>
                ) : (
                  <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest hidden sm:block">
                    COMPLETADO: {progress}% DEL FORMULARIO
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Footer */}
      <footer className="h-12 bg-natural-nav border-t border-natural-border px-8 flex items-center justify-between text-[10px] font-bold text-[#8a8a7e] uppercase tracking-widest shrink-0">
        <div>Foco Hub · Diagnóstico de Madurez en IA</div>
        <div>© 2026 FOCO HUB</div>
      </footer>

      {/* Modal para ingresar el nombre de la institución o unidad */}
      {isNameModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 non-printable">
          <div className="bg-white rounded-2xl border border-natural-border/70 p-6 max-w-md w-full shadow-2xl relative space-y-4 animate-in fade-in duration-200">
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-[#5A5A40]">Nombre de Evaluación</h3>
              <p className="text-xs text-slate-500 mt-1">
                Ingrese el nombre de la institución educativa o unidad académica para este diagnóstico (p. ej. "Universidad X — Facultad de Ingeniería", "Colegio Berchmans", etc.)
              </p>
            </div>
            
            <input 
              type="text"
              value={clientNameInput}
              onChange={(e) => setClientNameInput(e.target.value)}
              placeholder="p. ej. Diagnóstico 1"
              className="w-full px-4 py-2.5 rounded-xl border border-natural-border text-xs font-sans focus:outline-hidden focus:ring-2 focus:ring-natural-accent/30 focus:border-natural-accent bg-[#fcfcf9]"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter' && clientNameInput.trim()) {
                  confirmAndSaveDiagnostic();
                }
              }}
            />
            
            <div className="flex gap-3 justify-end text-[10px] font-extrabold uppercase tracking-wider">
              <button 
                onClick={() => setIsNameModalOpen(false)}
                className="px-4 py-2 border border-natural-border rounded-lg text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmAndSaveDiagnostic}
                disabled={!clientNameInput.trim()}
                className="px-4 py-2 bg-[#4a4a35] text-white hover:opacity-95 rounded-lg transition-all disabled:opacity-40 cursor-pointer"
              >
                Guardar y Finalizar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
