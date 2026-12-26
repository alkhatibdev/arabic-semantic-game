/**
 * Every word the site shows, in one place.
 *
 * To change what players read, edit the Arabic here: no component needs to
 * change. Groups follow the screen, and a comment says where each line shows.
 * Lines that take a value (a number, a word) are small functions: edit the
 * Arabic around the ${…} parts, and move them anywhere in the sentence.
 *
 * Wrap a word in **double stars** in the guide to show it in bold.
 *
 * Two pieces of text live outside this file, because Next.js reads them from
 * files: the link preview's image (app/opengraph-image.png, text drawn in) and
 * its description for screen readers (app/opengraph-image.alt.txt).
 *
 * Terms, one for each idea:
 * - «خمّن» is the action, and «المحاولات» the guesses and their count.
 * - «الكلمة السرية» is the word to find.
 * - «درجة التشابه» is the 0–100 score; قريب and بعيد name its bands.
 */

const name = "مدار";
const tagline = "خمّن الكلمة العربية من معناها";

export const copy = {
  /** The browser tab, the link preview and the home screen app. */
  site: {
    name,
    tagline,
    description:
      "لعبة كلمات عربية تختبر قدرتك على الربط بين المعاني. كل يوم تحدٍ جديد! خمّن كلمات مختلفة حتى تكتشف الكلمة السرية.",
    /** Tab title of a past day's game: "الكلمة #3 · 22 ديسمبر · مدار". */
    gameTitle: (gameNumber: number, date: string) => `الكلمة #${gameNumber} · ${date}`,
  },

  /** The header: logo, date, GitHub and help buttons. */
  header: {
    /** Read by screen readers as the page's main heading. */
    heading: (gameNumber: number, date: string) => `${name}: الكلمة #${gameNumber}، ${date}`,
    /** The logo, a link to today's word. */
    logo: `${name}، كلمة اليوم`,
    source: "مستودع المشروع على GitHub",
  },

  /** Moving between days: the date arrows, and links on the result card. */
  days: {
    nav: "التنقّل بين الأيام",
    previous: "الكلمة السابقة",
    next: "الكلمة التالية",
    today: "كلمة اليوم",
    playToday: "العب كلمة اليوم",
    playPrevious: "العب الكلمة السابقة",
    /** Above the countdown to tomorrow's word. */
    nextIn: "تظهر الكلمة الجديدة بعد",
  },

  /** The score at the top of the game: best guess, guess count, meter. */
  summary: {
    guesses: "المحاولات",
    won: "أحسنت! وجدتها",
    secretWord: "الكلمة السرية",
    closest: "أقرب كلمة",
    emptyTitle: "لم تبدأ التخمين بعد",
    emptyPrompt: "ما أول كلمة تخطر ببالك؟",
  },

  /**
   * How close a guess is, from the word itself to far away. Shown on chips,
   * the meter, the map's rings, the legend in the guide, and read out for each
   * guess. Keep each one short: the legend gives every band one narrow column.
   */
  bands: {
    center: "الكلمة",
    close: "قريب جدًا",
    near: "قريب",
    orbit: "متوسط",
    distant: "بعيد",
    far: "بعيد جدًا",
  },

  /** The bar that shows how close the best guess is. */
  meter: {
    /** Read by screen readers. */
    label: "درجة التشابه",
    empty: "لا توجد محاولات بعد",
    /** Under the far end of the bar's legend in the guide: "أقل من 40". */
    below: (score: number) => `أقل من ${score}`,
  },

  /** Read by screen readers in place of the map. */
  map: {
    label: "خريطة المعاني.",
    /** Once the game is over. */
    word: (word: string) => `الكلمة السرية في المركز هي: ${word}.`,
    closest: (words: string) => `أقرب الكلمات: ${words}`,
    empty: "لا توجد كلمات بعد",
  },

  /** The word field at the bottom. */
  guessForm: {
    label: "أدخل كلمة",
    placeholder: "اكتب كلمة عربية…",
    submit: "خمّن",
    sending: "جارٍ إرسال الكلمة…",
  },

  /** The list of guesses, in the side panel and its pop-up. */
  guesses: {
    title: (count: number) => `المحاولات · ${count}`,
    showAll: (count: number) => `عرض كل المحاولات · ${count}`,
    order: "ترتيب الكلمات",
    closest: "الأقرب",
    latest: "الأحدث",
    /** The tag beside the newest guess in the list. */
    newest: "الأحدث",
    empty: "ستظهر كلماتك هنا، مرتّبة من الأقرب إلى الأبعد.",
  },

  /** Hints: the button, the card in the side panel, and the pop-up. */
  hints: {
    title: "التلميحات",
    count: (used: number, max: number) => `${used} من ${max}`,
    modalTitle: (used: number, max: number) => `التلميحات · ${used} من ${max}`,
    /** The phone drawer, once a hint is shown. */
    latest: (order: number, max: number) => `التلميح ${order} من ${max}`,
    intro: "يساعدك كل تلميح على الاقتراب من معنى الكلمة السرية دون أن يكشفها.",
    request: "اطلب تلميحًا",
    /** In the small tag on the hint button. */
    left: (count: number) => `المتبقي: ${count}`,
    confirm: (next: number, max: number) =>
      `هل تريد كشف التلميح ${next} من ${max}؟ سيظهر عدد التلميحات التي استخدمتها في النتيجة عند مشاركتها.`,
    reveal: "اكشف التلميح",
    notNow: "ليس الآن",
    loading: "جارٍ إعداد التلميح…",
    /**
     * While a hint is on its way, one after another; lib/hintWait.ts says
     * when each one starts. Most hints arrive at once, so the first is
     * `loading`. The rest follow, in order, the thinking that goes into
     * writing a new hint, which can take a few minutes. They talk about that
     * thinking, never about time or waiting.
     */
    waiting: [
      "جارٍ إعداد التلميح…",
      "نتأمل معنى الكلمة…",
      "نبحث عن تلميح يقرّبك من الكلمة دون أن يكشفها…",
      "نقارن بين أكثر من فكرة لنختار أفضلها…",
      "نصوغ التلميح بعبارة واضحة…",
      "نراجع التلميح قبل أن نعرضه عليك…",
    ],
    /** Under the message once the wait gets long. */
    keepGuessing: "يمكنك متابعة التخمين، وسيظهر التلميح فور تجهيزه.",
    allUsed: "استخدمت جميع التلميحات. بقي أن تجد الكلمة!",
  },

  /** Giving up: the button and the question before it. */
  giveUp: {
    button: "أستسلم",
    title: "هل تريد الاستسلام؟",
    /** Also shown on past days, so it says "this day", not "today". */
    body: "إذا استسلمت، ستظهر الكلمة السرية وينتهي تحدي هذا اليوم، ولن تتمكن من مشاركة نتيجة فوز.",
    keepGoing: "سأواصل المحاولة",
    confirm: "نعم، أستسلم",
  },

  /** The card at the end of a game. */
  result: {
    firstTry: "وجدتها من المحاولة الأولى!",
    /** `attempts` is already counted out: "6 محاولات", "محاولتين". */
    foundIn: (attempts: string) => `وجدتها في ${attempts}`,
    closestBefore: (word: string) => `أقرب كلمة قبل اكتشافها: ${word}`,
    wordWas: (word: string) => `كانت الكلمة السرية: «${word}»`,
    gaveUpAtOnce: "استسلمت دون أي محاولة.",
    gaveUpAfter: (attempts: string, closest: string) =>
      `استسلمت بعد ${attempts}. وكانت أقرب كلمة: ${closest}`,
    streak: "سلسلة الانتصارات",
    share: "شارك نتيجتك",
  },

  /**
   * The message a player shares after finding the word. Most people who read
   * it have never played, so it says what the game is and invites them in.
   * The band markers go on their own line between `found` and the invitation.
   */
  share: {
    title: (gameNumber: number) => `${name} #${gameNumber} · ${tagline}`,
    /** "وجدتُ كلمة اليوم في 6 محاولات، دون تلميحات." */
    found: (word: string, effort: string, hints: string) => `وجدتُ ${word} ${effort}، ${hints}.`,
    /** The word, as `found` names it: today's, or one from a past day. */
    todayWord: "كلمة اليوم",
    pastWord: "الكلمة",
    /** The effort, as `found` names it. `attempts` is counted out: "6 محاولات". */
    firstTry: "من المحاولة الأولى",
    inAttempts: (attempts: string) => `في ${attempts}`,
    /** The last line, after the band markers. */
    invite: "هل تستطيع العثور عليها في محاولات أقل؟",
    inviteAfterFirstTry: "هل تستطيع العثور عليها أنت أيضًا؟",
    copied: "نُسخت النتيجة. يمكنك الآن لصقها ومشاركتها.",
    copyFailed: "تعذّر نسخ النتيجة.",
  },

  /** Read out by screen readers after each guess. */
  announce: {
    won: (word: string, attempts: string) => `أحسنت! الكلمة هي ${word}، وقد وجدتها في ${attempts}.`,
    gaveUp: (word: string) => `الكلمة السرية هي: ${word}.`,
    guess: (word: string, score: string, band: string) =>
      `${word}: درجة التشابه ${score}، ${band}.`,
  },

  /** How to play: opens by itself on a first visit, and from the "؟" button. */
  help: {
    title: "طريقة اللعب",
    intro: [
      "لعبة كلمات عربية يومية تُثري بها مفرداتك وأنت تستمتع. خمّن الكلمة السرية بمعناها لا بحروفها.",
      "اكتب أي كلمة عربية، وسيُظهر لك مدار درجة تشابه معناها مع معنى الكلمة السرية، من 0 إلى 100. فمثلًا، إذا كانت الكلمة «مستشفى»، فستكون كلمة «طبيب» قريبة منها في المعنى، بينما ستكون كلمة «بحر» بعيدة. جرّب كلمات مختلفة، واستفد من درجات التشابه حتى تكتشف الكلمة.",
      "تظهر كلماتك على الخريطة بحسب قرب معانيها من الكلمة السرية. كلما اقتربت الكلمة من المركز، زاد تشابه معناها مع الكلمة التي تبحث عنها.",
    ],
    scaleTitle: "مقياس درجة التشابه",
    scale:
      "الأزرق يدل على البعد، والبرتقالي على القرب، والذهبي على القرب الشديد. أما الشمس في نهاية المقياس فتمثّل الكلمة السرية نفسها.",
    outro: [
      "إذا احتجت إلى مساعدة، يمكنك طلب تلميح، أو الاستسلام لمعرفة الكلمة. تتغير الكلمة يوميًا عند منتصف الليل بتوقيت مكة المكرمة، ويمكنك العودة للعب كلمات الأيام السابقة متى شئت.",
    ],
    start: "ابدأ اللعب",
  },

  /** Loading, and the screen shown when a day cannot load. */
  status: {
    loading: "جارٍ تحميل الكلمة…",
    retry: "أعد المحاولة",
  },

  /** Messages when something goes wrong. */
  errors: {
    tooFast: "أرسلت محاولات كثيرة في وقت قصير. انتظر دقيقة ثم حاول مجددًا.",
    offline: "تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت ثم حاول مجددًا.",
    noWord: "لا توجد كلمة لهذا التاريخ.",
    loadFailed: "تعذّر تحميل اللعبة. حاول مجددًا.",
    guessFailed: "تعذّر إرسال الكلمة. حاول مجددًا.",
    repeatedGuess: "لقد جرّبت هذه الكلمة من قبل.",
    giveUpFailed: "تعذّر إنهاء اللعبة الآن. حاول مجددًا.",
    hintsUsedUp: (max: number) => `استخدمت جميع التلميحات المتاحة (${max} من ${max}).`,
    noHints: "لا توجد تلميحات لهذه الكلمة.",
    /** Often after a long wait, so it says the hint was not used up. */
    hintUnavailable: "لم يجهز التلميح هذه المرة، ولم يُحتسب عليك. حاول مجددًا بعد قليل.",
    hintFailed: "تعذّر تحميل التلميح. حاول مجددًا.",
  },

  /** Shared by many screens. */
  common: {
    close: "إغلاق",
    /** Names the side panel for screen readers. */
    details: "تفاصيل اللعبة",
  },

  /**
   * Counted words. Arabic has six plural forms (zero, one, two, few, many,
   * other): "3 محاولات" but "11 محاولة". Each form is used for the numbers it
   * names; a missing form falls back to `other`. `{n}` is the number.
   */
  counts: {
    attempts: {
      one: "محاولة واحدة",
      two: "محاولتين",
      few: "{n} محاولات",
      other: "{n} محاولة",
    },
    /** The phone drawer, beside "اطلب تلميحًا". */
    hintsLeft: {
      zero: "لا توجد تلميحات متبقية",
      one: "تلميح واحد متبقٍ",
      two: "تلميحان متبقيان",
      few: "{n} تلميحات متبقية",
      other: "{n} تلميحًا متبقيًا",
    },
    /** The result card and the shared message. */
    hintsUsed: {
      zero: "دون تلميحات",
      one: "بتلميح واحد",
      two: "بتلميحين",
      few: "بـ{n} تلميحات",
      other: "بـ{n} تلميحًا",
    },
    /** The win streak. */
    days: {
      one: "يوم واحد",
      two: "يومان",
      few: "{n} أيام",
      many: "{n} يومًا",
      other: "{n} يوم",
    },
  },
};
