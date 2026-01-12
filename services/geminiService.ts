
import { Subject, Grade, Question, StudyTopic, TestPrepPlan, HistoryItem, HistoryAnalysis, TestPrepDay, EnrolledCourse, DailyLesson, ClassroomMaterial, LessonPlan } from "../types.ts";

// SIMULATION DELAY HELPER
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const gradeOpenQuestion = async (
  questionText: string,
  modelAnswer: string,
  studentAnswer: string
): Promise<{ score: number; feedback: string }> => {
  await sleep(1500);
  return { 
    score: 85, 
    feedback: "זוהי תשובה מצוינת! בגרסת הדמו, הבדיקה היא סימולציה בלבד. בגרסה המלאה, ה-AI מנתח לעומק את הדיוק המדעי והלשוני שלך." 
  };
};

export const generateLessonPlan = async (
  topic: string,
  grade: string,
  additionalInfo: string
): Promise<LessonPlan> => {
  await sleep(3500);
  return {
    title: `מערך שיעור: ${topic}`,
    objectives: [
      `התלמיד יבין את המושגים המרכזיים ב${topic}.`,
      `התלמיד ידע ליישם את הכללים שנלמדו בפתרון בעיות מעשיות.`,
      `פיתוח חשיבה ביקורתית סביב הקשרים ב${topic}.`
    ],
    introduction: `מתחילים את השיעור עם שאלה מעוררת מחשבה או סרטון קצר המדגים את הרלוונטיות של ${topic} לחיי היומיום שלנו. המטרה היא לייצר חיבור רגשי וסקרנות לפני הצלילה לחומר העיוני.`,
    mainContent: `במהלך השיעור נסקור את שלושת העקרונות המובילים. נעשה שימוש במצגת אינטראקטיבית ונדגים פתרונות שלב אחר שלב. דגש מיוחד יינתן על ${additionalInfo || 'הנקודות המרכזיות בתוכנית הלימודים'}.`,
    activity: `התלמידים יתחלקו לקבוצות של 4. כל קבוצה תקבל מקרה בוחן (Case Study) שבו עליהם להשתמש בידע שרכשו בשיעור כדי להציע פתרון יצירתי. בסוף הפעילות, נציג מכל קבוצה ישתף את המסקנות.`,
    summary: `נסיים את השיעור בחידון מהיר (Kahoot או דומה) ונסכם את המסקנות העיקריות. התלמידים יקבלו משימת חשיבה קצרה לבית כדי להטמיע את החומר.`,
    resourcesNeeded: [
      "מקרן ומחשב",
      "דפי עבודה לקבוצות",
      "גישה לאינטרנט לחידון הסיכום"
    ]
  };
};

export const generateTestPrepPlan = async (
  subject: Subject,
  grade: Grade,
  topic: string,
  daysCount: number,
  attachment?: { mimeType: string; data: string }
): Promise<TestPrepPlan | null> => {
  await sleep(3000);
  return {
    id: Date.now().toString(),
    subject,
    targetTopic: topic || 'נושא דמו',
    totalDays: daysCount,
    days: Array.from({ length: daysCount }).map((_, i) => {
      // Generate more quiz questions (4 per day)
      const quiz = Array.from({ length: 4 }).map((_, qIdx) => {
        const correctIdx = Math.floor(Math.random() * 4);
        const options = ["אפשרות א'", "אפשרות ב'", "אפשרות ג'", "אפשרות ד'"];
        options[correctIdx] += " (התשובה הנכונה)";
        return {
          id: `q-${i}-${qIdx}`,
          text: `שאלה ${qIdx + 1} בנושא ${topic} (יום ${i + 1})?`,
          options: options,
          correctIndex: correctIdx,
          explanation: "זהו הסבר מפורט המדגים את הלוגיקה שמאחורי הפתרון בגרסה המלאה."
        };
      });

      // Generate more flashcards (6 per day)
      const flashcards = Array.from({ length: 6 }).map((_, fIdx) => ({
        front: `מושג מפתח ${fIdx + 1}`,
        back: `הסבר מפורט ומעמיק על מושג המפתח ה-${fIdx + 1} שנלמד ביום זה, כולל דוגמאות לשימוש.`
      }));

      // Generate more concept map links (5 per day)
      const conceptMap = [
        { from: topic, to: `תת-נושא ${i+1}.1`, relation: "כולל את" },
        { from: `תת-נושא ${i+1}.1`, to: `מושג יסוד א'`, relation: "מבוסס על" },
        { from: topic, to: `תת-נושא ${i+1}.2`, relation: "מתחלק ל" },
        { from: `תת-נושא ${i+1}.2`, to: `כלל יישומי`, relation: "דורש" },
        { from: `כלל יישומי`, to: `פתרון בעיה`, relation: "מוביל ל" }
      ];

      return {
        dayNumber: i + 1,
        title: `יום ${i + 1}: העמקה ותרגול מקיף ב${topic}`,
        summary: `זהו סיכום לימודי מקיף ליום ${i + 1}. בגרסת הדמו, התוכן מציג את המבנה המצופה מה-AI:
        
### נקודות מרכזיות
*   הגדרה של המושגים הבסיסיים.
*   הקשרים בין תתי-הנושאים השונים.
*   שיטות עבודה ופתרון בעיות.

בגרסה המלאה, כאן יופיע סיכום מפורט הכולל נוסחאות LaTeX, דוגמאות ספציפיות והסברים המותאמים אישית לרמה של ${grade}.`,
        videoSearchTerm: topic,
        quiz,
        flashcards,
        conceptMap
      };
    }),
    createdAt: Date.now(),
    completedDays: []
  };
};

export const generateSummary = async (subject: Subject, grade: Grade, topic: string): Promise<string> => {
  await sleep(2500);
  return `# סיכום דמו: ${topic}
  
זהו סיכום המיוצר באופן אוטומטי על ידי בינה מלאכותית. 
בגרסה המלאה, המערכת תסרוק את כל חומר הלימוד הרלוונטי ל**${subject}** עבור **${grade}** ותייצר סיכום מקיף הכולל:

*   **נקודות מפתח** חשובות לזכירה.
*   **נוסחאות מתמטיות** (אם רלוונטי).
*   **הקשר היסטורי** או מדעי.
*   **טיפים** להצלחה במבחן.

כרגע אתה נמצא במצב **תצוגה (Demo)**.`;
};

export const generateQuestions = async (
  subject: Subject, 
  grade: Grade, 
  topic?: string, 
  previousMistakes?: string[], 
  count: number = 5, 
  difficulty: 'MEDIUM' | 'HARD' = 'MEDIUM',
  mcqCount?: number,
  openCount?: number
): Promise<Question[]> => {
  await sleep(2000);
  const questions: Question[] = [];
  
  const total = mcqCount !== undefined && openCount !== undefined ? (mcqCount + openCount) : count;

  for (let i = 0; i < total; i++) {
    const isNextOpen = openCount !== undefined && i >= (mcqCount || 0);
    
    // Randomize correct index for multiple choice questions
    const correctIdx = Math.floor(Math.random() * 4);
    const options = ["אפשרות ראשונה", "אפשרות שנייה", "אפשרות שלישית", "אפשרות רביעית"];
    if (!isNextOpen) {
        options[correctIdx] += " (התשובה הנכונה)";
    }

    questions.push({
      id: `q-demo-${i}`,
      text: `שאלה מספר ${i + 1} ב${subject} (${grade}): נושא ${topic || 'כללי'}.`,
      type: isNextOpen ? 'OPEN' : 'MCQ',
      options: options,
      correctIndex: correctIdx,
      modelAnswer: "זוהי תשובת המודל לדוגמה עבור שאלה פתוחה בגרסת הדמו.",
      explanation: "זהו הסבר מפורט שמסביר למה התשובה שנבחרה היא הנכונה ואיך להשתפר להבא.",
      difficulty: difficulty
    });
  }
  return questions;
};

export const getStudyTopics = async (subject: Subject, grade: Grade): Promise<{summaries: StudyTopic[], tests: StudyTopic[]}> => {
  // We can keep using the static data for the list of topics
  const { STATIC_RESOURCES } = await import("./resourcesData.ts");
  const subjectResources = STATIC_RESOURCES[subject] || [];
  const filtered = subjectResources.filter(res => res.grades.includes(grade));
  
  return {
    summaries: filtered.map(res => ({ title: res.title, description: res.description, type: 'SUMMARY' })),
    tests: filtered.map(res => ({ title: res.title, description: res.description, type: 'TEST' }))
  };
};

export const analyzeHistory = async (history: HistoryItem[]): Promise<HistoryAnalysis | null> => {
  await sleep(2000);
  return {
    insight: "ניתוח הדמו מראה שאתה מתקדם יפה! בגרסה המלאה, ה-AI יזהה דפוסים בטעויות שלך וימליץ על חזרה ממוקדת.",
    strength: "התמדה וריכוז בנושאי הליבה.",
    weakness: "צורך בחיזוק מושגי יסוד מופשטים.",
    recommendations: ["חזרה על פרק המבוא", "תרגול נוסף של שאלות פתוחות"]
  };
};

export const getChatResponseStream = async (history: any[], message: string, subject: Subject, grade: Grade, attachment?: any) => {
  await sleep(1000);
  
  // Try to detect if the user is likely a teacher based on history or context
  // In this demo implementation, we'll keep the mock responses slightly dynamic
  const isLikelyTeacher = history.some(h => h.text && (h.text.includes('מורה') || h.text.includes('שיעור')));

  const mockResponses = isLikelyTeacher ? [
    `הבנתי את הבקשה שלך לגבי ${subject}. כפי שציינתי, בגרסת הדמו הצ'אט הוא הדמיה בלבד.`,
    ` בגרסה המלאה, תוכל להזין נושא ולקבל באופן מיידי מערך שיעור מובנה, בנק שאלות ברמות שונות או ניתוח פדגוגי של הישגי הכיתה.`,
    ` איך נוכל להמשיך להתרשם מהממשק הניהולי עבורך כאיש חינוך?`
  ] : [
    `שלום! אני מורה ה-AI שלך. בגרסת הדמו הזו, הצ'אט אינו פעיל באמת.`,
    ` בגרסה המלאה, תוכל לשאול אותי כל דבר על **${subject}** של **${grade}**,`,
    ` להעלות צילומים של שיעורי הבית שלך, ולקבל הסברים מפורטים צעד אחר צעד.`,
    ` איך עוד אוכל לעזור לך להתרשם מהממשק?`
  ];

  return (async function* () {
    for (const text of mockResponses) {
      await sleep(500);
      yield { text } as any;
    }
  })();
};

export const generateLessonContent = async (subject: Subject, grade: Grade, courseTitle: string, day: number): Promise<DailyLesson> => {
  await sleep(1500);
  return {
    title: `שיעור דמו: ${courseTitle} - יום ${day}`,
    content: `תוכן השיעור עבור ${courseTitle}. בגרסה המלאה, כאן יופיע מערך שיעור שלם הכולל מדיה, טקסט ואינטראקציה.`,
    videoSearchTerm: courseTitle,
    funFact: "עובדה מעניינת: בגרסה המלאה ה-AI מוצא עובדות מפתיעות כדי לעורר סקרנות!",
    quiz: {
      question: "שאלת בדיקה מהירה: האם זהו מצב דמו?",
      options: ["כן", "לא", "אולי", "לא יודע"],
      correctIndex: 0
    }
  };
};

export const getCourseTopics = async (subject: Subject, grade: Grade): Promise<StudyTopic[]> => {
  const { COURSES_DB } = await import("./courseData.ts");
  const courses = COURSES_DB[subject] || [];
  return courses.map(course => ({ title: course.title, description: course.description, type: 'SUMMARY' }));
};
