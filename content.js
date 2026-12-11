// Spielmodi und Aufgaben. Gerne erweitern!
//
// Ablauf pro Runde: Das "Opfer" schreibt einen Kommentar (oder wählt ein Foto).
// Ein anderer Spieler, der "Verdreher", schreibt dazu den Rahmen, in dem der
// Kommentar steht (Ort, Spendenaktion, Schlagzeile ...). Dann wird abgestimmt.

const MODES = [
  {
    id: "checkin",
    name: "Check-In",
    emoji: "📍",
    victimHint: "Schreib einen Kommentar zu einem Ort. Verrate nicht, welcher Ort es ist!",
    twistHint: "Schreib den Ort, an dem dieser Kommentar eingecheckt wurde. Je peinlicher, desto besser.",
    twistLabel: "Eingecheckt bei",
    commentLabel: "Kommentar",
    twistPlaceholder: "z. B. Notaufnahme Klinikum Nord",
    twistMax: 80,
    prompts: [
      "Schreib einen Kommentar darüber, was du gerade riechst.",
      "Schreib, was dich hier gerade am meisten stört.",
      "Schreib, warum du hier eigentlich nicht sein dürftest.",
      "Schreib, wen du hier gerade zufällig getroffen hast.",
      "Schreib eine Bewertung, die mit „Beim nächsten Mal bringe ich …“ beginnt.",
      "Schreib, was hier gleich passieren wird.",
      "Schreib, was du hier heimlich getan hast, als keiner geschaut hat.",
      "Schreib, warum du hier deine Mutter nicht mitgebracht hast.",
    ],
  },
  {
    id: "crowdfunding",
    name: "Spendenaktion",
    emoji: "💸",
    victimHint: "Schreib einen Kommentar zu einer Spendenaktion. Verrate nicht, wofür gesammelt wird!",
    twistHint: "Schreib den Titel der Spendenaktion, unter der dieser Kommentar steht.",
    twistLabel: "Spendenaktion",
    commentLabel: "Kommentar eines Unterstützers",
    twistPlaceholder: "z. B. Neue Leber für Herrn Schulz",
    twistMax: 80,
    prompts: [
      "Schreib, warum du genau 3 Euro gespendet hast.",
      "Schreib eine Nachricht an den Ersteller der Aktion.",
      "Schreib, wofür du das Geld lieber ausgeben würdest.",
      "Schreib, was du dir als Dankeschön wünschst.",
      "Schreib einen verzweifelten Spendenaufruf an deine Familie.",
      "Schreib einen Kommentar, den du später bereuen wirst.",
      "Schreib, warum dich diese Aktion persönlich getroffen hat.",
      "Schreib eine Drohung an alle, die nicht gespendet haben.",
    ],
  },
  {
    id: "jobs",
    name: "Job-Netzwerk",
    emoji: "💼",
    victimHint: "Beschreib eine Person, einen Gegenstand oder eine Sache für einen Karriere-Beitrag.",
    twistHint: "Empfiehl eine Person oder ein Ding, auf das diese Beschreibung passt.",
    twistLabel: "Empfohlen",
    commentLabel: "Empfehlungsschreiben",
    twistPlaceholder: "z. B. Gerhard aus der Buchhaltung",
    twistMax: 60,
    prompts: [
      "Beschreib den schlimmsten Kollegen, den man haben kann.",
      "Beschreib, was dein Chef über dich sagt, wenn du nicht im Raum bist.",
      "Beschreib etwas, das du heimlich an deinem Arbeitsplatz tust.",
      "Beschreib die Stärken von jemandem, dem du etwas schuldest.",
      "Beschreib, warum man dich unbedingt einstellen muss.",
      "Beschreib einen Gegenstand, ohne den du nicht arbeiten kannst.",
      "Beschreib deine größte Schwäche so, dass sie wie eine Stärke klingt.",
      "Beschreib, wie dein letzter Arbeitstag enden wird.",
    ],
  },
  {
    id: "news",
    name: "Nachrichtenseite",
    emoji: "📰",
    victimHint: "Schreib einen Leserkommentar zu einer Nachricht. Verrate nicht, worum es geht!",
    twistHint: "Schreib die Schlagzeile, unter der dieser Kommentar steht.",
    twistLabel: "Schlagzeile",
    commentLabel: "Leserkommentar",
    twistPlaceholder: "z. B. Bürgermeister in Gartenteich gefunden",
    twistMax: 90,
    prompts: [
      "Schreib einen wütenden Kommentar, der mit „Typisch!“ anfängt.",
      "Schreib einen Kommentar, der mit „Ich hab's ja schon immer gesagt“ anfängt.",
      "Schreib, was du dazu von deinem Opa gehört hast.",
      "Schreib einen Kommentar, bei dem du dich selbst verrätst.",
      "Schreib einen Kommentar, der mit „Früher war das anders“ beginnt.",
      "Schreib, warum das alles die Schuld deines Nachbarn ist.",
      "Schreib einen Kommentar, den du anonym abgibst.",
      "Schreib, was du mit den Verantwortlichen machen würdest.",
    ],
  },
  {
    id: "social",
    name: "Social Media",
    emoji: "📱",
    victimHint: "Schreib einen Beitrag, so wie du ihn posten würdest.",
    twistHint: "Schreib die Hashtags, die unter diesen Beitrag gehören.",
    twistLabel: "Hashtags",
    commentLabel: "Beitrag",
    twistAfter: true,
    twistPlaceholder: "#zuspät #wasistnurlos #nichtmeinKind",
    twistMax: 90,
    prompts: [
      "Schreib einen Beitrag über dein Wochenende.",
      "Schreib einen Beitrag über das Essen, das du gerade vor dir hast.",
      "Schreib einen Beitrag über eine Dummheit, die du gestern gemacht hast.",
      "Schreib einen Beitrag, in dem du dich bei jemandem entschuldigst.",
      "Schreib einen Beitrag über deine größte Angst.",
      "Schreib einen Beitrag, der dein Liebesleben beschreibt.",
      "Schreib einen Beitrag über das Geschenk, das du nie bekommen hast.",
      "Schreib einen Beitrag, den du nachts um 3 Uhr posten würdest.",
    ],
  },
  {
    id: "network",
    name: "Soziales Netzwerk",
    emoji: "🧑‍🤝‍🧑",
    victimHint: "Schreib ein Update über deinen Tag oder dein Leben.",
    twistHint: "Schreib das Lebensereignis, auf das sich dieses Update in Wahrheit bezieht.",
    twistLabel: "Lebensereignis",
    commentLabel: "Status-Update",
    twistPlaceholder: "z. B. Umzug in den Keller der Schwiegereltern",
    twistMax: 100,
    prompts: [
      "Schreib, wie dein Tag bisher war.",
      "Schreib, was du heute früh bereut hast.",
      "Schreib ein Update zu deinem Liebesleben.",
      "Schreib, wie es dir finanziell geht.",
      "Schreib, was du allen noch unbedingt mitteilen musst.",
      "Schreib, wie es deiner Familie gerade geht.",
      "Schreib, was sich bei dir diese Woche verändert hat.",
      "Schreib, wie du dich nach der Sache von gestern fühlst.",
    ],
  },
  {
    id: "store",
    name: "Online-Shop",
    emoji: "🛒",
    victimHint: "Schreib eine Produktbewertung. Verrate nicht, was du gekauft hast!",
    twistHint: "Schreib den Namen des Produkts, das hier bewertet wird.",
    twistLabel: "Produkt",
    commentLabel: "Kundenbewertung",
    twistPlaceholder: "z. B. Gebrauchte Urne, leicht angeknabbert",
    twistMax: 70,
    prompts: [
      "Schreib eine Bewertung mit 1 Stern.",
      "Schreib eine Bewertung mit 5 Sternen, die aber unheimlich klingt.",
      "Schreib, wie das Produkt dein Leben verändert hat.",
      "Schreib, warum du das Produkt zurückschicken willst.",
      "Schreib, was dein Partner zu dem Kauf gesagt hat.",
      "Schreib, was beim ersten Benutzen passiert ist.",
      "Schreib, warum du das Produkt nie hättest kaufen sollen.",
      "Schreib, was die Nachbarn zum Produkt gesagt haben.",
    ],
  },
  {
    id: "video",
    name: "Videoportal",
    emoji: "▶️",
    victimHint: "Schreib einen Kommentar unter einem Video. Verrate nicht, was zu sehen ist!",
    twistHint: "Schreib den Titel des Videos, unter dem dieser Kommentar steht.",
    twistLabel: "Videotitel",
    commentLabel: "Kommentar",
    twistPlaceholder: "z. B. Opa erklärt sein Testament (extrem laut)",
    twistMax: 80,
    prompts: [
      "Schreib einen Kommentar, der mit „Ich muss weinen“ anfängt.",
      "Schreib einen Kommentar, der mit „Wer schaut das 2026 noch?“ beginnt.",
      "Schreib einen Kommentar, den du nach dem dritten Ansehen verfasst.",
      "Schreib einen Kommentar, der dein schlimmstes Geheimnis verrät.",
      "Schreib, welchen Teil du dir ungefähr 40-mal angesehen hast.",
      "Schreib einen Kommentar an die Person im Video.",
      "Schreib, warum du dieses Video nicht deiner Mutter zeigen kannst.",
      "Schreib einen Kommentar, der mit „Erster!“ beginnt und dann sehr traurig wird.",
    ],
  },
  {
    id: "forum",
    name: "Internetforum",
    emoji: "💬",
    victimHint: "Schreib eine Antwort auf eine Frage. Die Frage kennst du nicht!",
    twistHint: "Schreib die Frage, auf die diese Antwort die Lösung ist.",
    twistLabel: "Frage im Forum",
    commentLabel: "Beste Antwort",
    twistPlaceholder: "z. B. Wie werde ich meine Schwiegermutter los?",
    twistMax: 100,
    prompts: [
      "Gib einen Ratschlag, der mit „Das Wichtigste ist“ beginnt.",
      "Schreib eine Antwort, die mit „Ich bin kein Arzt, aber“ beginnt.",
      "Schreib, wie man das Problem „sicher“ in 3 Schritten löst.",
      "Schreib eine Antwort, die mit „Hab ich auch mal gemacht“ beginnt.",
      "Schreib eine Antwort, die mit Warnung und Ausrufezeichen beginnt.",
      "Schreib eine Antwort, die dir jemand um 4 Uhr morgens gegeben hat.",
      "Schreib eine Antwort mit einem Geheimtipp von der Oma.",
      "Schreib eine Antwort, für die du im echten Leben gesperrt würdest.",
    ],
  },
  {
    id: "photo",
    name: "Fotoportal",
    emoji: "📸",
    photo: true,
    mult: 2,
    victimHint: "Such dir eines der beiden Fotos aus. Wähle weise!",
    twistHint: "Schreib die Bildunterschrift zu diesem Foto.",
    twistLabel: "Bildunterschrift",
    commentLabel: "Foto",
    twistPlaceholder: "Schreib deine Bildunterschrift …",
    twistMax: 100,
    prompts: [],
  },
];

// Fotos liegen in public/photos (p*: Unsplash-Lizenz, o*: CC0/gemeinfrei über Openverse, siehe CREDITS.md).
// Neue Fotos einfach als p<Nummer>.jpg ablegen und hier eintragen.
const PHOTOS = [
  "/photos/p1062.jpg",
  "/photos/p1025.jpg",
  "/photos/p21.jpg",
  "/photos/p22.jpg",
  "/photos/p133.jpg",
  "/photos/p146.jpg",
  "/photos/p91.jpg",
  "/photos/p64.jpg",
  "/photos/o1.jpg",
  "/photos/o2.jpg",
  "/photos/o10.jpg",
  "/photos/o12.jpg",
  "/photos/o19.jpg",
  "/photos/o34.jpg",
  "/photos/o38.jpg",
  "/photos/o41.jpg",
  "/photos/o46.jpg",
  "/photos/o47.jpg",
  "/photos/o50.jpg",
  "/photos/o61.jpg",
  "/photos/o66.jpg",
  "/photos/o67.jpg",
  "/photos/o69.jpg",
  "/photos/o72.jpg",
  "/photos/o92.jpg",
  "/photos/o95.jpg",
  "/photos/o105.jpg",
  "/photos/o106.jpg",
  "/photos/o107.jpg",
  "/photos/o113.jpg",
  "/photos/o115.jpg",
  "/photos/o123.jpg",
  "/photos/o125.jpg",
  "/photos/o137.jpg",
  "/photos/o138.jpg",
  "/photos/o140.jpg",
  "/photos/o144.jpg",
  "/photos/o148.jpg",
  "/photos/o150.jpg",
  "/photos/o153.jpg",
  "/photos/o160.jpg",
  "/photos/o162.jpg",
  "/photos/o169.jpg",
  "/photos/o178.jpg",
  "/photos/o180.jpg",
  "/photos/o181.jpg",
  "/photos/o185.jpg",
  "/photos/o186.jpg",
  "/photos/o191.jpg",
  "/photos/o199.jpg",
  "/photos/o202.jpg",
  "/photos/o203.jpg",
  "/photos/o208.jpg",
  "/photos/o242.jpg",
  "/photos/o244.jpg",
  "/photos/o247.jpg",
  "/photos/o252.jpg",
  "/photos/o254.jpg",
  "/photos/o255.jpg",
  "/photos/o277.jpg",
  "/photos/o290.jpg",
  "/photos/o291.jpg",
  "/photos/o305.jpg",
  "/photos/o314.jpg",
  "/photos/o315.jpg",
  "/photos/o321.jpg",
  "/photos/o345.jpg",
];

// Meme-Vorlagen mit nur EINEM Bild (keine Mehrfach-Panels). Die Bilder werden von Imgflip verlinkt.
// Ungeeignete Vorlage? Zeile löschen. Weitere: https://imgflip.com/memetemplates
const MEME_TEMPLATES = [
  "https://i.imgflip.com/1ur9b0.jpg", // Distracted Boyfriend
  "https://i.imgflip.com/3oevdk.jpg", // Bernie I Am Once Again Asking For Your Support
  "https://i.imgflip.com/46e43q.png", // Always Has Been
  "https://i.imgflip.com/23ls.jpg", // Disaster Girl
  "https://i.imgflip.com/28j0te.jpg", // Epic Handshake
  "https://i.imgflip.com/2fm6x.jpg", // Waiting Skeleton
  "https://i.imgflip.com/1ihzfe.jpg", // X, X Everywhere
  "https://i.imgflip.com/3pdf2w.png", // Bernie Sanders Once Again Asking
  "https://i.imgflip.com/54hjww.jpg", // Trade Offer
  "https://i.imgflip.com/24y43o.jpg", // Change My Mind
  "https://i.imgflip.com/21uy0f.jpg", // Y'all Got Any More Of That
  "https://i.imgflip.com/1bij.jpg", // One Does Not Simply
  "https://i.imgflip.com/3gdsh1.jpg", // George Bush 9/11
  "https://i.imgflip.com/1otk96.jpg", // Mocking Spongebob
  "https://i.imgflip.com/72epa9.png", // 0 days without (Lenny, Simpsons)
  "https://i.imgflip.com/1o00in.jpg", // Is This A Pigeon
  "https://i.imgflip.com/26am.jpg", // Ancient Aliens
  "https://i.imgflip.com/8d317n.png", // Absolute Cinema
  "https://i.imgflip.com/2xscjb.png", // You Guys are Getting Paid
  "https://i.imgflip.com/gtj5t.jpg", // Oprah You Get A
  "https://i.imgflip.com/64sz4u.png", // Megamind peeking
  "https://i.imgflip.com/1h7in3.jpg", // Roll Safe Think About It
  "https://i.imgflip.com/3eqjd8.jpg", // Spider Man Triple
  "https://i.imgflip.com/3i7p.jpg", // Imagination Spongebob
  "https://i.imgflip.com/1e7ql7.jpg", // Evil Kermit
  "https://i.imgflip.com/1bip.jpg", // Bad Luck Brian
  "https://i.imgflip.com/2oo7h0.jpg", // Domino Effect
  "https://i.imgflip.com/1itoun.jpg", // Charlie Conspiracy (Always Sunny in Philidelphia)
  "https://i.imgflip.com/3po4m7.jpg", // Anime Girl Hiding from Terminator
  "https://i.imgflip.com/58eyvu.png", // where monkey
  "https://i.imgflip.com/1bhw.jpg", // Grandma Finds The Internet
  "https://i.imgflip.com/4acd7j.png", // Laughing Leo
  "https://i.imgflip.com/3nx72a.png", // Grant Gustin over grave
  "https://i.imgflip.com/3kwur5.jpg", // All My Homies Hate
  "https://i.imgflip.com/1op9wy.jpg", // Whisper and Goosebumps
  "https://i.imgflip.com/27qxmb.jpg", // You know, I'm something of a scientist myself
  "https://i.imgflip.com/7b51kw.png", // A second plane has just hit
  "https://i.imgflip.com/65939r.jpg", // Megamind no bitches
  "https://i.imgflip.com/1bgw.jpg", // Futurama Fry
  "https://i.imgflip.com/176h0h.jpg", // say the line bart! simpsons
  "https://i.imgflip.com/1yxkcp.jpg", // Blank Nut Button
  "https://i.imgflip.com/5o32tt.png", // Gus Fring we are not the same
  "https://i.imgflip.com/39t1o.jpg", // Leonardo Dicaprio Cheers
  "https://i.imgflip.com/2cjr7j.jpg", // is this butterfly
  "https://i.imgflip.com/hmt3v.jpg", // Look At Me
  "https://i.imgflip.com/44eggm.png", // Bugs bunny communist
  "https://i.imgflip.com/hlmst.jpg", // I'm The Captain Now
  "https://i.imgflip.com/5youx3.jpg", // whe i'm in a competition and my opponent is
  "https://i.imgflip.com/9sw43.jpg", // But That's None Of My Business
  "https://i.imgflip.com/8k0sa.jpg", // Star Wars Yoda
  "https://i.imgflip.com/2t8r9a.png", // Here it comes
];

module.exports = { MODES, PHOTOS, MEME_TEMPLATES };
