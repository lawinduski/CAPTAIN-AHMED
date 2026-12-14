// 200-question language exam (plain script)
// 200-QUESTION LANGUAGE EXAM
const questionBank = {
  de: {
    A1: [
      { q: "Wie _____ du?", opts: ["heiße", "heißt", "heißen", "bist"], ans: 1 },
      { q: "Ich _____ aus Duhok.", opts: ["komme", "kommst", "kommt", "kommen"], ans: 0 },
      { q: "Das _____ mein Bruder Ahmed.", opts: ["bin", "bist", "ist", "sind"], ans: 2 },
      { q: "Wir _____ Deutsch in der Schule.", opts: ["lerne", "lernst", "lernt", "lernen"], ans: 3 },
      { q: "Hast du _____ Auto?", opts: ["ein", "eine", "einen", "einer"], ans: 0 },
      { q: "Ich trinke gern _____ Kaffee.", opts: ["ein", "eine", "einen", "einem"], ans: 2 },
      { q: "Wie alt _____ Sie?", opts: ["bin", "bist", "ist", "sind"], ans: 3 },
      { q: "Guten _____, Herr Müller!", opts: ["Nacht", "Morgen", "Auf Wiedersehen", "Tschüss"], ans: 1 },
      { q: "Er _____ 20 Jahre alt.", opts: ["hat", "ist", "sind", "bin"], ans: 1 },
      { q: "Wo _____ du jetzt?", opts: ["wohne", "wohnst", "wohnt", "wohnen"], ans: 1 },
      { q: "_____ Buch liegt auf dem Tisch.", opts: ["Der", "Die", "Das", "Den"], ans: 2 },
      { q: "Ich habe _____ Hunger.", opts: ["kein", "keine", "keinen", "nicht"], ans: 2 },
      { q: "Am Montag _____ ich zum Arzt.", opts: ["gehe", "gehst", "geht", "gehen"], ans: 0 },
      { q: "Wie viel _____ das Brot?", opts: ["koste", "kostest", "kostet", "kosten"], ans: 2 },
      { q: "_____ kommt ihr? – Aus Kurdistan.", opts: ["Wo", "Wohin", "Woher", "Was"], ans: 2 },
      { q: "Sie _____ sehr gut Englisch.", opts: ["spreche", "sprichst", "spricht", "sprechen"], ans: 2 },
      { q: "Wir fahren _____ dem Bus.", opts: ["mit", "nach", "zu", "in"], ans: 0 },
      { q: "Es ist halb _____. (8:30)", opts: ["acht", "neun", "sieben", "zehn"], ans: 1 },
      { q: "Ich möchte bitte _____ Wasser.", opts: ["einen", "ein", "eine", "einer"], ans: 1 },
      { q: "_____ ist dein Geburtstag?", opts: ["Wer", "Wann", "Wo", "Wie"], ans: 1 },
      { q: "Die Kinder _____ im Garten.", opts: ["spielt", "spielst", "spielen", "spiele"], ans: 2 },
      { q: "Kannst du mir bitte _____?", opts: ["helfe", "hilfst", "helfen", "hilft"], ans: 2 },
      { q: "Ich _____ heute Abend zu Hause.", opts: ["bleibe", "bleibst", "bleibt", "bleiben"], ans: 0 },
      { q: "_____ Telefonnummer ist 0750...", opts: ["Mein", "Meine", "Meinen", "Meinem"], ans: 1 },
      { q: "Vielen _____ für Ihre Hilfe!", opts: ["Bitte", "Dank", "Tag", "Gut"], ans: 1 }
    ],
    A2: [
      { q: "Gestern _____ ich ins Kino gegangen.", opts: ["habe", "bin", "war", "hatte"], ans: 1 },
      { q: "Er hat den ganzen Tag _____.", opts: ["gearbeitet", "arbeitete", "arbeiten", "arbeitet"], ans: 0 },
      { q: "Ich bleibe zu Hause, _____ ich krank bin.", opts: ["aber", "denn", "weil", "und"], ans: 2 },
      { q: "Wir fahren im Sommer _____ Deutschland.", opts: ["in", "nach", "zu", "auf"], ans: 1 },
      { q: "Kannst du mir _____ Stift geben?", opts: ["der", "die", "das", "den"], ans: 3 },
      { q: "Ich interessiere mich _____ Musik.", opts: ["auf", "für", "über", "mit"], ans: 1 },
      { q: "Mein Bruder ist _____ als ich.", opts: ["groß", "größer", "am größten", "große"], ans: 1 },
      { q: "Du _____ hier nicht rauchen.", opts: ["darfst", "musst", "willst", "magst"], ans: 0 },
      { q: "Als ich Kind _____, spielte ich viel.", opts: ["bin", "war", "habe", "hatte"], ans: 1 },
      { q: "Sie hat sich über das Geschenk _____.", opts: ["freuen", "gefreut", "freute", "freut"], ans: 1 },
      { q: "Ich warte schon lange _____ den Bus.", opts: ["für", "über", "auf", "an"], ans: 2 },
      { q: "Wann _____ der Zug in Berlin an?", opts: ["kommt", "fährt", "geht", "steht"], ans: 0 },
      { q: "Er zieht _____ warmen Mantel an.", opts: ["sein", "seine", "seinen", "seinem"], ans: 2 },
      { q: "Wir haben uns im Urlaub gut _____.", opts: ["erholt", "erholen", "erholte", "erholst"], ans: 0 },
      { q: "Ich weiß nicht, _____ er heute kommt.", opts: ["dass", "ob", "weil", "wenn"], ans: 1 },
      { q: "Das Essen schmeckt _____ gut.", opts: ["am besten", "besser", "sehr", "mehr"], ans: 2 },
      { q: "Bitte _____ Sie das Fenster!", opts: ["öffnen", "öffnet", "öffnest", "geöffnet"], ans: 0 },
      { q: "Ich habe keine Zeit, _____ ich viel lernen muss.", opts: ["da", "oder", "sondern", "aber"], ans: 0 },
      { q: "Der Film war _____ langweilig.", opts: ["ziemlich", "mehr", "vieler", "am"], ans: 0 },
      { q: "Nach dem Essen _____ wir spazieren.", opts: ["gehen", "gingen", "gegangen", "geht"], ans: 0 },
      { q: "Er hilft _____ alten Frau über die Straße.", opts: ["die", "der", "den", "das"], ans: 1 },
      { q: "Ich freue mich _____ das Wochenende.", opts: ["auf", "in", "mit", "bei"], ans: 0 },
      { q: "_____ du mir bitte das Salz reichen?", opts: ["Könntest", "Kann", "Könnt", "Konnte"], ans: 0 },
      { q: "Sie trägt heute ein _____ Kleid.", opts: ["rot", "rote", "rotes", "roten"], ans: 2 },
      { q: "Wir sind mit dem Flugzeug _____.", opts: ["geflogen", "fliegen", "flog", "fliegt"], ans: 0 }
    ],
    B1: [
      { q: "Obwohl es stark regnete, _____ wir spazieren.", opts: ["gingen", "gehen", "gegangen", "geht"], ans: 0 },
      { q: "Das ist der Mann, _____ ich gestern geholfen habe.", opts: ["der", "den", "dem", "dessen"], ans: 2 },
      { q: "Je mehr man übt, _____ besser spricht man.", opts: ["umso", "als", "wie", "so"], ans: 0 },
      { q: "Ich habe vergessen, die Tür _____.", opts: ["abschließen", "abzuschließen", "abgeschlossen", "schließt ab"], ans: 1 },
      { q: "Anstatt zu lernen, _____ er den ganzen Tag fern.", opts: ["sah", "sehen", "gesehen", "sieht"], ans: 0 },
      { q: "Wenn ich viel Geld _____, würde ich eine Weltreise machen.", opts: ["habe", "hatte", "hätte", "haben"], ans: 2 },
      { q: "Der Brief _____ gestern von der Sekretärin geschrieben.", opts: ["wird", "wurde", "worden", "ist"], ans: 1 },
      { q: "Er tut so, als _____ er alles wissen.", opts: ["würde", "wird", "war", "ist"], ans: 0 },
      { q: "_____ des schlechten Wetters fand das Konzert statt.", opts: ["Wegen", "Trotz", "Während", "Statt"], ans: 1 },
      { q: "Die Prüfung war schwieriger, _____ ich gedacht hatte.", opts: ["wie", "als", "dass", "ob"], ans: 1 },
      { q: "Man muss darauf achten, gesund _____.", opts: ["zu leben", "leben", "gelebt", "lebt"], ans: 0 },
      { q: "Die Frau, _____ Tasche gestohlen wurde, rief die Polizei.", opts: ["die", "der", "deren", "dessen"], ans: 2 },
      { q: "Nachdem wir gegessen _____, tranken wir Tee.", opts: ["haben", "hatten", "waren", "sind"], ans: 1 },
      { q: "Es ist wichtig, _____ man pünktlich zum Termin erscheint.", opts: ["ob", "dass", "weil", "damit"], ans: 1 },
      { q: "Er lernt Deutsch, _____ in Deutschland zu studieren.", opts: ["damit", "um", "für", "weil"], ans: 1 },
      { q: "Diese Aufgabe lässt sich leicht _____.", opts: ["lösen", "gelöst", "zu lösen", "löst"], ans: 0 },
      { q: "Sowohl mein Vater _____ auch meine Mutter arbeiten.", opts: ["und", "als", "wie", "oder"], ans: 1 },
      { q: "Ich bin davon überzeugt, _____ wir Erfolg haben werden.", opts: ["dass", "ob", "was", "wer"], ans: 0 },
      { q: "Während der Fahrt _____ man nicht telefonieren.", opts: ["darf", "muss", "soll", "kann"], ans: 0 },
      { q: "Der Vertrag muss bis morgen unterschrieben _____.", opts: ["werden", "wird", "wurde", "worden"], ans: 0 },
      { q: "Er hat sich entschuldigt, _____ er zu spät gekommen ist.", opts: ["dafür, dass", "damit", "obwohl", "trotzdem"], ans: 0 },
      { q: "Ich hätte dir gern _____, aber ich hatte keine Zeit.", opts: ["geholfen", "helfen", "hilft", "half"], ans: 0 },
      { q: "Die Entscheidung hängt _____ ab, wie viel Zeit wir haben.", opts: ["darauf", "davon", "dafür", "darüber"], ans: 1 },
      { q: "Weder mein Bruder _____ meine Schwester war dort.", opts: ["oder", "noch", "und", "als"], ans: 1 },
      { q: "Bis nächsten Monat _____ ich den Kurs beendet haben.", opts: ["werde", "bin", "habe", "würde"], ans: 0 }
    ],
    B2: [
      { q: "Angesichts der aktuellen Lage _____ Maßnahmen ergriffen werden.", opts: ["müssen", "dürfen", "mögen", "wollen"], ans: 0 },
      { q: "Es liegt auf der _____, dass diese Lösung am effektivsten ist.", opts: ["Hand", "Seite", "Stelle", "Erde"], ans: 0 },
      { q: "Je komplexer das Problem, _____ sorgfältiger muss die Analyse sein.", opts: ["desto", "als", "wie", "damit"], ans: 0 },
      { q: "Der Vorschlag stieß bei den Mitarbeitern auf große _____.", opts: ["Zustimmung", "Zustimmen", "zugestimmt", "zustimmend"], ans: 0 },
      { q: "Hätte ich das früher _____, hätte ich anders gehandelt.", opts: ["gewusst", "wissen", "wusste", "weiß"], ans: 0 },
      { q: "Die Regierung hat ein neues Gesetz in Kraft _____.", opts: ["gesetzt", "gestellt", "gebracht", "gelegt"], ans: 0 },
      { q: "Er ist nicht in der _____, diese Verantwortung zu übernehmen.", opts: ["Lage", "Stelle", "Möglichkeit", "Art"], ans: 0 },
      { q: "_____ es sich um ein Missverständnis handelt, klären wir das sofort.", opts: ["Sofern", "Trotzdem", "Obwohl", "Hingegen"], ans: 0 },
      { q: "Die Ergebnisse lassen darauf _____, dass die Methode funktioniert.", opts: ["schließen", "denken", "glauben", "zeigen"], ans: 0 },
      { q: "Man sollte keine voreiligen Schlüsse _____.", opts: ["ziehen", "machen", "nehmen", "geben"], ans: 0 },
      { q: "Dieser Aspekt darf keineswegs außer Acht _____ werden.", opts: ["gelassen", "genommen", "gesetzt", "gebracht"], ans: 0 },
      { q: "Im _____ zu seinem Vorgänger arbeitet er sehr strukturiert.", opts: ["Gegensatz", "Vergleich", "Unterschied", "Bezug"], ans: 0 },
      { q: "Die Firma steht vor einer großen wirtschaftlichen _____.", opts: ["Herausforderung", "Forderung", "Erfordernis", "Aufforderung"], ans: 0 },
      { q: "Es versteht sich von _____, dass Pünktlichkeit erwartet wird.", opts: ["selbst", "allein", "eigen", "natürlich"], ans: 0 },
      { q: "In _____ auf Ihre Anfrage teilen wir Ihnen Folgendes mit.", opts: ["Bezug", "Antwort", "Grund", "Hinblick"], ans: 0 },
      { q: "Die Verhandlungen wurden ohne Ergebnis _____.", opts: ["abgebrochen", "unterbrochen", "zerbrochen", "gebrochen"], ans: 0 },
      { q: "Er verfügt über langjährige _____ im Bereich IT.", opts: ["Erfahrung", "Erlebnis", "Kenntnis", "Wissen"], ans: 0 },
      { q: "Das Projekt konnte dank der guten Zusammenarbeit realisiert _____.", opts: ["werden", "worden", "wird", "wurde"], ans: 0 },
      { q: "Sie hat maßgeblich zum Erfolg des Unternehmens _____.", opts: ["beigetragen", "getragen", "eingetragen", "übertragen"], ans: 0 },
      { q: "Unter keinen _____ darf dieses Dokument veröffentlicht werden.", opts: ["Umständen", "Bedingungen", "Gründen", "Fällen"], ans: 0 },
      { q: "Die Studie weist eindeutige Parallelen _____.", opts: ["auf", "an", "ein", "aus"], ans: 0 },
      { q: "Es bleibt _____, wie sich der Markt weiterentwickelt.", opts: ["abzuwarten", "warten", "gewartet", "erwarten"], ans: 0 },
      { q: "Der Wissenschaftler stellte eine neue Theorie _____.", opts: ["auf", "ein", "vor", "ab"], ans: 0 },
      { q: "Seine Argumentation war äußerst _____ und überzeugend.", opts: ["schlüssig", "geschlossen", "abschließend", "entschlossen"], ans: 0 },
      { q: "Wir müssen alle Faktoren in Betracht _____.", opts: ["ziehen", "nehmen", "stellen", "legen"], ans: 0 }
    ]
  },
  en: {
    A1: [
      { q: "Where _____ you from?", opts: ["is", "am", "are", "be"], ans: 2 },
      { q: "My name _____ Ahmed and I live in Duhok.", opts: ["am", "is", "are", "be"], ans: 1 },
      { q: "She _____ a student at C.G.T Institute.", opts: ["am", "are", "is", "were"], ans: 2 },
      { q: "We _____ English every Monday.", opts: ["study", "studies", "studying", "studied"], ans: 0 },
      { q: "I have _____ apple in my bag.", opts: ["a", "an", "the", "two"], ans: 1 },
      { q: "They _____ not at home right now.", opts: ["is", "am", "are", "was"], ans: 2 },
      { q: "_____ old is your brother?", opts: ["Who", "What", "How", "Where"], ans: 2 },
      { q: "He _____ to work by bus every day.", opts: ["go", "goes", "going", "gone"], ans: 1 },
      { q: "There _____ three books on the table.", opts: ["is", "are", "am", "be"], ans: 1 },
      { q: "Can you _____ me, please?", opts: ["help", "helps", "helping", "helped"], ans: 0 },
      { q: "This is _____ car. It belongs to me.", opts: ["I", "me", "my", "mine"], ans: 2 },
      { q: "What time _____ the flight leave?", opts: ["do", "does", "is", "are"], ans: 1 },
      { q: "I _____ coffee in the morning.", opts: ["drink", "drinks", "drinking", "drank"], ans: 0 },
      { q: "_____ is your favorite color?", opts: ["Who", "Where", "What", "When"], ans: 2 },
      { q: "Look! The plane _____ right now.", opts: ["land", "lands", "is landing", "landed"], ans: 2 },
      { q: "We don't have _____ sugar left.", opts: ["some", "any", "many", "a"], ans: 1 },
      { q: "My birthday is _____ May.", opts: ["on", "at", "in", "to"], ans: 2 },
      { q: "She _____ speak German very well.", opts: ["can", "cans", "is can", "to can"], ans: 0 },
      { q: "_____ are my keys? I can't find them.", opts: ["Who", "Where", "When", "Why"], ans: 1 },
      { q: "He _____ breakfast at 7:00 AM.", opts: ["have", "has", "having", "had"], ans: 1 },
      { q: "I am _____ tired today.", opts: ["very", "many", "much", "lot"], ans: 0 },
      { q: "Do you _____ football?", opts: ["like", "likes", "liking", "liked"], ans: 0 },
      { q: "The hotel is _____ to the airport.", opts: ["near", "next", "between", "in"], ans: 1 },
      { q: "Yesterday _____ Sunday.", opts: ["is", "were", "was", "are"], ans: 2 },
      { q: "Nice to _____ you!", opts: ["meet", "meets", "meeting", "met"], ans: 0 }
    ],
    A2: [
      { q: "Yesterday I _____ a ticket to Istanbul.", opts: ["buy", "buying", "bought", "buys"], ans: 2 },
      { q: "She is _____ than her sister.", opts: ["tall", "taller", "tallest", "more tall"], ans: 1 },
      { q: "We _____ to Dubai next month.", opts: ["will travel", "traveled", "traveling", "travels"], ans: 0 },
      { q: "What _____ you doing at 8 PM last night?", opts: ["was", "were", "are", "did"], ans: 1 },
      { q: "I have never _____ to Germany before.", opts: ["be", "was", "been", "went"], ans: 2 },
      { q: "You _____ wear a seatbelt in the car.", opts: ["must", "can", "may", "might"], ans: 0 },
      { q: "This is the _____ hotel in the city.", opts: ["good", "better", "best", "most good"], ans: 2 },
      { q: "He didn't _____ to school yesterday.", opts: ["go", "went", "gone", "going"], ans: 0 },
      { q: "I'm interested _____ learning new languages.", opts: ["on", "at", "in", "for"], ans: 2 },
      { q: "How _____ money do you need for the trip?", opts: ["many", "much", "few", "lot"], ans: 1 },
      { q: "While I was walking, it _____ to rain.", opts: ["start", "starts", "started", "starting"], ans: 2 },
      { q: "She speaks English very _____.", opts: ["good", "well", "better", "best"], ans: 1 },
      { q: "We have lived here _____ 2020.", opts: ["for", "since", "from", "during"], ans: 1 },
      { q: "Could you _____ me the way to the station?", opts: ["say", "tell", "speak", "talk"], ans: 1 },
      { q: "I don't mind _____ early in the morning.", opts: ["wake up", "waking up", "woke up", "to wake"], ans: 1 },
      { q: "The movie was so _____ that I fell asleep.", opts: ["bored", "boring", "bore", "bores"], ans: 1 },
      { q: "If it rains tomorrow, we _____ stay home.", opts: ["will", "would", "did", "had"], ans: 0 },
      { q: "There isn't _____ milk in the fridge.", opts: ["many", "enough", "few", "several"], ans: 1 },
      { q: "He is looking _____ his lost passport.", opts: ["at", "for", "after", "up"], ans: 1 },
      { q: "They _____ already finished their homework.", opts: ["has", "have", "had", "are"], ans: 1 },
      { q: "My phone is _____ expensive than yours.", opts: ["much", "more", "most", "very"], ans: 1 },
      { q: "She decided _____ a German course.", opts: ["take", "taking", "to take", "took"], ans: 2 },
      { q: "We arrived _____ the airport two hours early.", opts: ["in", "on", "at", "to"], ans: 2 },
      { q: "_____ you ever visited London?", opts: ["Did", "Have", "Are", "Were"], ans: 1 },
      { q: "Please turn _____ the light when you leave.", opts: ["off", "on", "in", "over"], ans: 0 }
    ],
    B1: [
      { q: "If I _____ more time, I would learn another language.", opts: ["have", "had", "will have", "having"], ans: 1 },
      { q: "The visa application _____ processed by the embassy.", opts: ["is being", "are being", "have been", "were"], ans: 0 },
      { q: "Despite _____ tired, he continued studying.", opts: ["he was", "being", "of being", "to be"], ans: 1 },
      { q: "That's the hotel _____ we stayed last summer.", opts: ["which", "where", "who", "whose"], ans: 1 },
      { q: "I wish I _____ speak German fluently.", opts: ["can", "could", "will", "may"], ans: 1 },
      { q: "By the time we arrived, the flight _____.", opts: ["already left", "had already left", "has left", "leaves"], ans: 1 },
      { q: "She asked me where I _____ from.", opts: ["come", "came", "coming", "have come"], ans: 1 },
      { q: "You had better _____ your passport before traveling.", opts: ["check", "to check", "checking", "checked"], ans: 0 },
      { q: "He avoided _____ my question directly.", opts: ["answer", "to answer", "answering", "answered"], ans: 2 },
      { q: "Neither Ahmed _____ his brother was at the office.", opts: ["or", "nor", "and", "but"], ans: 1 },
      { q: "This book is worth _____.", opts: ["read", "to read", "reading", "reads"], ans: 2 },
      { q: "I used to _____ in Germany five years ago.", opts: ["live", "living", "lived", "lives"], ans: 0 },
      { q: "Unless you _____ hard, you won't pass the exam.", opts: ["study", "don't study", "studied", "will study"], ans: 0 },
      { q: "The man _____ car was stolen called the police.", opts: ["who", "whom", "whose", "which"], ans: 2 },
      { q: "We are looking forward to _____ from you soon.", opts: ["hear", "hearing", "heard", "be heard"], ans: 1 },
      { q: "She suggested _____ to a different restaurant.", opts: ["go", "to go", "going", "went"], ans: 2 },
      { q: "It's high time we _____ a decision.", opts: ["make", "made", "making", "will make"], ans: 1 },
      { q: "He succeeded _____ passing the B1 German exam.", opts: ["on", "at", "in", "for"], ans: 2 },
      { q: "The meeting was put _____ until next week.", opts: ["off", "out", "away", "down"], ans: 0 },
      { q: "I would rather _____ at home tonight.", opts: ["stay", "to stay", "staying", "stayed"], ans: 0 },
      { q: "Not only did he pass, _____ he also got the highest score.", opts: ["and", "but", "so", "yet"], ans: 1 },
      { q: "She had her hair _____ yesterday.", opts: ["cut", "cutting", "to cut", "cuts"], ans: 0 },
      { q: "I'm not used to _____ up so early.", opts: ["get", "getting", "got", "gets"], ans: 1 },
      { q: "The more you practice, the _____ confident you become.", opts: ["most", "more", "much", "many"], ans: 1 },
      { q: "He apologized _____ being late to the class.", opts: ["for", "about", "of", "on"], ans: 0 }
    ],
    B2: [
      { q: "Had I known about the delay, I _____ earlier.", opts: ["would leave", "would have left", "left", "had left"], ans: 1 },
      { q: "Scarcely _____ the airport when the plane took off.", opts: ["had we reached", "we had reached", "we reached", "did we reach"], ans: 0 },
      { q: "The company is on the _____ of signing a major contract.", opts: ["verge", "edge", "border", "limit"], ans: 0 },
      { q: "His explanation was far from _____.", opts: ["convincing", "convinced", "convince", "convinces"], ans: 0 },
      { q: "It is imperative that every student _____ on time.", opts: ["arrives", "arrive", "arrived", "arriving"], ans: 1 },
      { q: "She took it for _____ that the visa would be approved.", opts: ["granted", "given", "sure", "certain"], ans: 0 },
      { q: "No sooner had he arrived _____ the meeting began.", opts: ["when", "than", "then", "that"], ans: 1 },
      { q: "The new policy will come into _____ next month.", opts: ["effect", "affect", "action", "power"], ans: 0 },
      { q: "I can't help _____ that we missed an important detail.", opts: ["thinking", "to think", "think", "thought"], ans: 0 },
      { q: "Regardless _____ the cost, we must ensure top quality.", opts: ["of", "from", "about", "to"], ans: 0 },
      { q: "The manager was reluctant _____ the new proposal.", opts: ["approve", "to approve", "approving", "approved"], ans: 1 },
      { q: "By next year, I _____ my B2 certificate.", opts: ["will obtain", "will have obtained", "obtained", "am obtaining"], ans: 1 },
      { q: "The project fell _____ due to a lack of funding.", opts: ["through", "out", "off", "away"], ans: 0 },
      { q: "He was accused _____ falsifying the documents.", opts: ["of", "for", "with", "about"], ans: 0 },
      { q: "Seldom _____ such a well-organized travel agency.", opts: ["have I seen", "I have seen", "I saw", "did I saw"], ans: 0 },
      { q: "The witness gave a _____ account of the incident.", opts: ["vivid", "alive", "living", "lively"], ans: 0 },
      { q: "We need to take all circumstances into _____.", opts: ["account", "mind", "thought", "view"], ans: 0 },
      { q: "She is widely regarded _____ one of the best instructors.", opts: ["as", "like", "for", "to"], ans: 0 },
      { q: "The negotiations reached a _____ after five hours.", opts: ["deadlock", "deadline", "deadend", "deadbeat"], ans: 0 },
      { q: "Little _____ that his life was about to change.", opts: ["did he know", "he knew", "he knows", "had he know"], ans: 0 },
      { q: "The agreement is _____ to final approval by the board.", opts: ["subject", "liable", "prone", "open"], ans: 0 },
      { q: "He managed to _____ the difficulties and succeed.", opts: ["overcome", "overtake", "overthrow", "overlook"], ans: 0 },
      { q: "Their success can be attributed _____ hard work.", opts: ["to", "for", "with", "by"], ans: 0 },
      { q: "It goes without _____ that preparation is key.", opts: ["saying", "telling", "speaking", "talking"], ans: 0 },
      { q: "The two theories are mutually _____.", opts: ["exclusive", "excluded", "excluding", "exclusion"], ans: 0 }
    ]
  }
};

let activeExamQuestions = [];
let lastExamSummary = "";

function startSelectedExam() {
  const lang = document.getElementById("selectExamLang").value;
  const level = document.getElementById("selectExamLevel").value;
  activeExamQuestions = questionBank[lang][level];

  const langLabel = lang === "de" ? "🇩🇪 ئەڵمانی (German)" : "🇬🇧 ئینگلیزی (English)";
  document.getElementById("activeExamHeader").innerText = `ئەزموونا زمانێ ${langLabel} — ئاستێ ${level} (٢٥ پرسیار)`;
  
  const container = document.getElementById("examContainer");
  container.innerHTML = "";

  activeExamQuestions.forEach((item, qIdx) => {
    let optsHTML = "";
    item.opts.forEach((opt, oIdx) => {
      optsHTML += `
        <label class="flex items-center gap-2 bg-slate-800/90 hover:bg-slate-800 p-2.5 rounded-xl border border-slate-700/70 cursor-pointer text-xs text-slate-200">
          <input type="radio" name="exam_q_${qIdx}" value="${oIdx}" class="accent-amber-500">
          <span dir="ltr">${opt}</span>
        </label>
      `;
    });
    container.innerHTML += `
      <div class="bg-slate-900/95 p-4 rounded-2xl border border-slate-800 space-y-3">
        <p class="font-bold text-white text-xs sm:text-sm" dir="ltr">${qIdx + 1}. ${item.q}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${optsHTML}</div>
      </div>
    `;
  });

  document.getElementById("examSetupBox").classList.add("hidden");
  document.getElementById("examResultBox").classList.add("hidden");
  document.getElementById("activeExamBox").classList.remove("hidden");
}

function closeExamBox() {
  document.getElementById("activeExamBox").classList.add("hidden");
  document.getElementById("examResultBox").classList.add("hidden");
  document.getElementById("examSetupBox").classList.remove("hidden");
}

function submitLanguageExam() {
  let score = 0;
  activeExamQuestions.forEach((item, idx) => {
    const selected = document.querySelector(`input[name="exam_q_${idx}"]:checked`);
    if (selected && Number(selected.value) === item.ans) score++;
  });

  const lang = document.getElementById("selectExamLang").value;
  const level = document.getElementById("selectExamLevel").value;
  const langName = lang === "de" ? "ئەڵمانی (German)" : "ئینگلیزی (English)";

  let statusMsg = "";
  if (score >= 20) statusMsg = `🎉 نایابە! تۆ ئاستێ (${level}) ب سەرکەفتیانە دەرباز کر و دشێی بچییە ئاستێ بلندتر.`;
  else if (score >= 12) statusMsg = `👏 باشە! ئاستێ تە گونجایە بۆ کۆرسێ (${level}) ل پەیمانگەها C.G.T.`;
  else statusMsg = `🌟 پێشنیار دکەین دەست ب کۆرسێ سەرەتایی بکەی ل پەیمانگەها C.G.T دا کو بناغەیەکێ بهێز دابمەزرینی.`;

  lastExamSummary = `زمان: ${langName} | ئاست: ${level} | نمرە: ${score} ژ 25`;
  document.getElementById("examScoreText").innerText = `نمرەیا تە: ${score} ژ ٢٥ (ئاستێ ${level})`;
  document.getElementById("examAdviceText").innerText = statusMsg;
  
  document.getElementById("activeExamBox").classList.add("hidden");
  document.getElementById("examResultBox").classList.remove("hidden");
}

function sendExamResultWhatsApp() {
  const msg = `سلاڤ پەیمانگەها C.G.T، من ئەزموونا ٢٥ پرسیاری ل سەر وێبسایتی ئەنجام دا:\n📊 *${lastExamSummary}*\nمن دڤێت خۆ د کۆرسی دا تۆمار بکەم.`;
  window.open(`https://wa.me/${CA_CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
}
  
