/* ============================================================
   MINI-LEÇONS DU CARNET DE BTS (contenu ; le mécanisme est src/lecons.js)
   Écrites pour une élève qui ne connaît pas encore le cours : mots de tous les jours, chaque mot
   technique expliqué dans la même phrase, un exemple chiffré (la boutique de Sam, inventée),
   un calcul à faire soi-même avec le pas à pas, le piège, puis « à retenir ».
   Choisies d'après ses « pas compris » des 10, 13 et 20 décembre 2026 (trésorerie et signe moins,
   EBE, valeur ajoutée, CAF, ratio d'indépendance financière), puis, le 20 décembre au soir, trois leçons de
   méthode pour ses premières cartes de CEJM, d'anglais et de culture générale (raisonnement juridique,
   compte rendu, l'épreuve de CGE) : leurs exercices sont des choix, avec une variante.
   Écran : { titre, texte: [...], lignes: [[libellé, montant]...], question, reponse, etapes, choix, bonne }
   ============================================================ */
const LECONS = [
  {
    id: "tresorerie", chap: "sfd-bilan", court: "FRNG, BFR, trésorerie", duree: 5,
    titre: "FRNG, BFR, trésorerie : l’argent de l’entreprise en 3 tiroirs",
    mots: ["FRNG", "BFR", "trésorerie", "fonds de roulement", "besoin en fonds"],
    ecrans: [
      { titre: "L’idée", texte: [
        "Imagine l’argent d’une entreprise rangé dans 3 tiroirs.",
        "Tiroir 1, le FRNG (fonds de roulement) : l’argent stable, celui des propriétaires et des emprunts longs, qui reste une fois payé ce que l’entreprise garde longtemps : son local, ses machines, ses véhicules.",
        "Tiroir 2, le BFR (besoin en fonds de roulement) : l’argent bloqué par l’activité de tous les jours : le stock pas encore vendu, les clients qui n’ont pas encore payé. Les fournisseurs pas encore payés en débloquent une partie.",
        "Tiroir 3, la trésorerie nette : ce qui reste vraiment sur le compte en banque. C’est le tiroir 1 moins le tiroir 2."] },
      { titre: "Tiroir 1 : le FRNG", texte: ["Sam a ouvert une boutique. Son argent stable : son apport et un emprunt sur 5 ans. Avec, il a payé son local et son matériel."],
        lignes: [["Ressources stables (apport + emprunt sur 5 ans)", "100 000 €"], ["− Emplois stables (local, four, caisse)", "70 000 €"], ["= FRNG", "30 000 €"]],
        apres: ["Il reste 30 000 € d’argent stable pour faire tourner la boutique."] },
      { titre: "Tiroir 2 : le BFR", texte: ["Chaque jour, de l’argent reste bloqué dans l’activité de Sam."],
        lignes: [["Stock pas encore vendu", "8 000 €"], ["+ Clients qui n’ont pas encore payé", "12 000 €"], ["− Fournisseurs que Sam n’a pas encore payés", "5 000 €"], ["= BFR", "15 000 €"]],
        apres: ["15 000 € sont bloqués par l’activité (en simplifiant : on ne garde que ces trois lignes)."] },
      { titre: "Tiroir 3 : la trésorerie nette", lignes: [["FRNG", "30 000 €"], ["− BFR", "15 000 €"], ["= Trésorerie nette", "15 000 €"]],
        apres: [
          "Positive : Sam a 15 000 € d’avance sur son compte.",
          "Si son BFR avait été de 40 000 € : 30 000 − 40 000 = −10 000 €. Négative : il lui manque 10 000 €, et c’est la banque qui les avance (un découvert).",
          "C’est ce que veut dire « l’entreprise dépend de crédits bancaires à court terme » : elle vit à découvert."] },
      {"titre": "Bon signe ou signal d’alerte ?", "texte": ["Calculer ne suffit pas : à l’examen, on te demande ce que chaque résultat veut dire pour l’entreprise."], "lignes": [["FRNG positif", "bon signe"], ["FRNG négatif", "signal d’alerte"], ["BFR positif", "normal"], ["BFR négatif", "bon signe"], ["Trésorerie nette positive", "bon signe"], ["Trésorerie nette négative", "signal d’alerte"]], "apres": ["FRNG négatif : des locaux ou des machines sont payés avec de l’argent à court terme. C’est risqué.", "BFR positif : presque toutes les entreprises en ont un (du stock, des clients qui paient plus tard). Ce qui compte, c’est que le FRNG le couvre.", "Trésorerie nette négative : l’entreprise vit à découvert et paie des intérêts à la banque.", "Ta phrase, en trois morceaux : le chiffre, ce qu’il veut dire, la conséquence. « Le FRNG de Sam est positif (30 000 €) : son argent durable paie tout son matériel et il lui reste 30 000 €, donc il n’a pas besoin de la banque pour faire tourner sa boutique. »"]},
      { titre: "Le piège du signe moins", texte: [
        "Parfois le BFR est négatif : les clients paient tout de suite et l’entreprise paie ses fournisseurs plus tard. L’activité ne bloque pas d’argent, elle en apporte.",
        "Trésorerie nette = FRNG − BFR. Avec un FRNG de 30 000 € et un BFR de −5 000 € : 30 000 − (−5 000).",
        "Enlever un nombre négatif, c’est ajouter. Si on t’enlève une dette de 5 €, tu as 5 € de plus.",
        "Donc 30 000 − (−5 000) = 30 000 + 5 000 = 35 000 €."] },
      { titre: "À toi (1/3)", question: "FRNG = 50 000 € ; BFR = −8 000 €. Quelle est la trésorerie nette ?", reponse: 58000, unite: "€",
        etapes: ["Trésorerie nette = FRNG − BFR.", "Le BFR est négatif : moins un nombre négatif, c’est plus.", "50 000 + 8 000 = 58 000 €."],
        variante: { question: "FRNG = 45 000 € ; BFR = −6 000 €. Quelle est la trésorerie nette ?", reponse: 51000, unite: "€",
          etapes: ["Trésorerie nette = FRNG − BFR.", "Le BFR est négatif : moins un nombre négatif, c’est plus.", "45 000 + 6 000 = 51 000 €."] } },
      { titre: "À toi (2/3)", question: "FRNG = 20 000 € ; BFR = 26 000 €. Quelle est la trésorerie nette ?", reponse: -6000, unite: "€",
        etapes: ["Trésorerie nette = FRNG − BFR.", "20 000 − 26 000 : on enlève plus qu’on n’a, le résultat est négatif.", "26 000 − 20 000 = 6 000, donc la trésorerie nette vaut −6 000 € : l’entreprise vit à découvert."],
        variante: { question: "FRNG = 15 000 € ; BFR = 24 000 €. Quelle est la trésorerie nette ?", reponse: -9000, unite: "€",
          etapes: ["Trésorerie nette = FRNG − BFR.", "15 000 − 24 000 : on enlève plus qu’on n’a, le résultat est négatif.", "24 000 − 15 000 = 9 000, donc la trésorerie nette vaut −9 000 € : l’entreprise vit à découvert."] } },
      {"titre": "À toi (3/3)", "question": "La boutique de Sam : FRNG 30 000 €, BFR 40 000 €, donc trésorerie nette −10 000 €. Pour Sam, c’est…", "choix": ["Un bon signe : il a un BFR", "Un signal d’alerte : il vit à découvert"], "bonne": 1, "etapes": ["Trésorerie nette = 30 000 − 40 000 = −10 000 € : elle est négative.", "Son argent durable ne couvre pas tout son BFR : il lui manque 10 000 €.", "C’est la banque qui avance ces 10 000 € (un découvert), et Sam paie des intérêts : c’est un signal d’alerte."], "variante": {"question": "Une autre boutique : FRNG 50 000 €, BFR 20 000 €, donc trésorerie nette 30 000 €. Pour elle, c’est…", "choix": ["Un bon signe : elle a de l’argent d’avance", "Un signal d’alerte : elle vit à découvert"], "bonne": 0, "etapes": ["Trésorerie nette = 50 000 − 20 000 = 30 000 € : elle est positive.", "Le FRNG couvre tout le BFR, et il reste 30 000 € sur le compte.", "Pas de découvert : c’est un bon signe."]}}
    ],
    retenir: ["FRNG = ressources stables − emplois stables", "BFR = stocks + créances clients − dettes fournisseurs (en simplifiant)", "Trésorerie nette = FRNG − BFR",
      "Trésorerie nette négative : l’entreprise vit à découvert, elle dépend de la banque à court terme", "Moins un nombre négatif = plus : 30 000 − (−5 000) = 35 000",
      "Lire le résultat : FRNG et trésorerie positifs, bon signe ; trésorerie négative, signal d’alerte (découvert) ; BFR positif, normal si le FRNG le couvre"]
  },
  {
    id: "sig", chap: "sfd-sig", court: "Les soldes de gestion", duree: 4,
    titre: "Les soldes de gestion : un escalier qui descend",
    mots: ["EBE", "valeur ajoutée", "marge commerciale", "résultat d’exploitation", "richesse créée", "intérêts"],
    ecrans: [
      { titre: "L’idée", texte: [
        "On part de ce que l’entreprise vend, puis on enlève ses dépenses une par une, comme on descend un escalier. Chaque marche a un nom : c’est un « solde ».",
        "Une charge, c’est de l’argent qui sort : on l’enlève (signe moins). On n’additionne jamais une charge au solde."] },
      { titre: "Marche 1 : la marge commerciale", texte: ["Sam achète des produits et les revend plus cher."],
        lignes: [["Ventes de marchandises", "50 000 €"], ["− Coût d’achat des marchandises vendues", "30 000 €"], ["= Marge commerciale", "20 000 €"]] },
      { titre: "Marche 2 : la valeur ajoutée", lignes: [["Marge commerciale", "20 000 €"], ["− Consommations venant de l’extérieur (loyer, électricité, téléphone)", "6 000 €"], ["= Valeur ajoutée", "14 000 €"]],
        apres: [
          "La valeur ajoutée, c’est la richesse que l’entreprise a créée elle-même, une fois payé ce qu’elle achète aux autres. Si elle fabrique, on ajoute aussi sa production.",
          "« Quel solde mesure la richesse créée par l’entreprise ? » La valeur ajoutée."] },
      { titre: "Marche 3 : l’EBE", lignes: [["Valeur ajoutée", "14 000 €"], ["+ Subventions d’exploitation (une aide reçue)", "0 €"], ["− Impôts et taxes", "1 000 €"], ["− Charges de personnel (salaires et cotisations)", "9 000 €"], ["= EBE (excédent brut d’exploitation)", "4 000 €"]],
        apres: ["L’EBE, c’est ce que rapporte l’activité une fois payés l’État (impôts et taxes) et les salariés.", "La subvention est la seule ligne avec un plus : c’est une aide reçue, pas une dépense."] },
      { titre: "Marche 4 : le résultat d’exploitation", lignes: [["EBE", "4 000 €"], ["− Dotations aux amortissements (l’usure du matériel)", "1 500 €"], ["= Résultat d’exploitation", "2 500 €"]],
        apres: ["Les intérêts des emprunts ne sont pas encore là : ils sont retirés juste après, dans le résultat financier. L’impôt sur les bénéfices vient tout à la fin."] },
      { titre: "À toi", question: "Valeur ajoutée 100 000 € ; impôts et taxes 5 000 € ; charges de personnel 60 000 €. Quel est l’EBE ?", reponse: 35000, unite: "€",
        etapes: ["EBE = valeur ajoutée − impôts et taxes − charges de personnel.", "100 000 − 5 000 = 95 000.", "95 000 − 60 000 = 35 000 €. Les deux charges s’enlèvent : on ne les additionne jamais à la valeur ajoutée."],
        variante: { question: "Valeur ajoutée 80 000 € ; impôts et taxes 4 000 € ; charges de personnel 50 000 €. Quel est l’EBE ?", reponse: 26000, unite: "€",
          etapes: ["EBE = valeur ajoutée − impôts et taxes − charges de personnel.", "80 000 − 4 000 = 76 000.", "76 000 − 50 000 = 26 000 €."] } }
    ],
    retenir: ["Marge commerciale = ventes de marchandises − coût d’achat des marchandises vendues", "Valeur ajoutée = marge commerciale + production − consommations venant de l’extérieur : la richesse créée",
      "EBE = valeur ajoutée + subventions d’exploitation − impôts et taxes − charges de personnel", "Résultat d’exploitation = EBE − dotations aux amortissements (et les autres produits et charges d’exploitation)",
      "Une charge = un moins ; les intérêts d’emprunt sont dans le résultat financier"]
  },
  {
    id: "caf", chap: "sfd-sig", court: "La CAF", duree: 3,
    titre: "La CAF : l’argent que l’entreprise garde pour elle",
    mots: ["CAF", "autofinancement", "dotations"],
    ecrans: [
      { titre: "L’idée", texte: [
        "La CAF (capacité d’autofinancement), c’est l’argent que l’entreprise a vraiment gagné dans l’année et qu’elle peut garder pour elle.",
        "Elle sert à payer ses projets sans demander à la banque : rembourser ses emprunts, acheter une nouvelle machine, verser des dividendes à ses propriétaires.",
        "« À quoi sert la CAF ? » À financer l’entreprise elle-même."] },
      { titre: "Pourquoi on rajoute les amortissements", texte: [
        "Sam a payé son four 10 000 € il y a deux ans. Chaque année, le comptable compte une partie de ce prix comme une charge : la dotation aux amortissements, l’usure du four.",
        "Mais cette année, Sam n’a sorti aucun euro pour son four : il est payé depuis longtemps.",
        "Le résultat a donc été diminué par une charge qui n’a rien coûté cette année. Pour retrouver l’argent vraiment gagné, on la rajoute."] },
      { titre: "Un exemple", lignes: [["Résultat de l’exercice", "10 000 €"], ["+ Dotations aux amortissements", "4 000 €"], ["= CAF", "14 000 €"]],
        apres: ["Sam a vraiment gagné 14 000 € cette année, même si son résultat n’est que de 10 000 €."] },
      { titre: "À toi", question: "Résultat de l’exercice 25 000 € ; dotations aux amortissements 8 000 € ; aucune cession, aucune reprise. Quelle est la CAF ?", reponse: 33000, unite: "€",
        etapes: ["On part du résultat : 25 000 €.", "On rajoute les dotations, qui n’ont rien coûté cette année : + 8 000 €.", "25 000 + 8 000 = 33 000 €."],
        variante: { question: "Résultat de l’exercice 40 000 € ; dotations aux amortissements 12 000 € ; aucune cession, aucune reprise. Quelle est la CAF ?", reponse: 52000, unite: "€",
          etapes: ["On part du résultat : 40 000 €.", "On rajoute les dotations, qui n’ont fait sortir aucun argent : + 12 000 €.", "40 000 + 12 000 = 52 000 €."] } },
      { titre: "Le piège", texte: [
        "Le résultat n’est pas la CAF : il est plus petit, parce qu’il a été diminué par l’amortissement.",
        "Si l’énoncé parle d’une machine vendue (une cession) ou de reprises, il y a des lignes en plus. La méthode reste la même : on garde seulement l’argent vraiment gagné par l’activité."] }
    ],
    retenir: ["CAF = résultat de l’exercice + dotations aux amortissements (et provisions) − reprises", "Sans cession ni reprise : CAF = résultat + dotations", "La CAF sert à financer l’entreprise elle-même : remboursements, investissements"]
  },
  {
    id: "independance", chap: "sfd-ratios", court: "L’indépendance financière", duree: 4,
    titre: "Le ratio d’indépendance financière : la part des dettes",
    mots: ["indépendance", "indépendante", "dépendante", "endettement", "dettes financières", "capitaux propres"],
    ecrans: [
      { titre: "L’idée", texte: [
        "Être indépendante, pour une entreprise, c’est ne pas trop dépendre de la banque.",
        "On compare deux choses : ce qu’elle doit aux banques (ses dettes financières, c’est-à-dire ses emprunts) et l’argent de ses propriétaires (ses capitaux propres)."] },
      { titre: "Le calcul", lignes: [["Dettes financières (emprunts, sans le découvert)", "155 400 €"], ["÷ Capitaux propres", "210 000 €"], ["= Ratio d’indépendance financière", "0,74"]],
        apres: ["155 400 ÷ 210 000 = 0,74. Un ratio n’a pas d’unité : on écrit 0,74, ni « 0,74 % » ni « 0,74 € ».", "Si l’annexe l’appelle « taux d’endettement », on le donne en pourcentage : 0,74 × 100 = 74 %."] },
      { titre: "Que conclure ?", texte: [
        "Ici, plus le ratio est bas, plus l’entreprise est indépendante : elle doit peu par rapport à ce que ses propriétaires ont apporté.",
        "Repère courant : en dessous de 1, ses dettes financières ne dépassent pas ses capitaux propres. Au-dessus de 1, elle doit plus aux banques que ce que ses propriétaires ont mis : elle dépend de ses emprunts.",
        "0,74 est en dessous de 1 : l’entreprise est indépendante, elle peut encore emprunter.",
        "Un nouvel emprunt fait monter le ratio : les dettes grossissent, les capitaux propres non."] },
      { titre: "Le piège", texte: [
        "Lis toujours la formule de l’annexe. Dans tes sujets de BTS (Boissineau, Metzger), c’est dettes financières ÷ capitaux propres.",
        "Certains livres font le calcul à l’envers (capitaux propres ÷ ressources stables, avec une limite de 0,5) : ce n’est pas celui de tes sujets.",
        "Si l’énoncé donne une autre limite (par exemple 0,9) ou une moyenne du secteur, c’est elle qui compte."] },
      { titre: "À toi (1/2)", question: "Dettes financières 120 000 € ; capitaux propres 300 000 €. Quel est le ratio d’indépendance financière ?", reponse: 0.4, unite: "",
        etapes: ["Ratio = dettes financières ÷ capitaux propres.", "120 000 ÷ 300 000 = 0,4.", "Sans unité : 0,4. C’est bas : l’entreprise est indépendante."],
        variante: { question: "Dettes financières 90 000 € ; capitaux propres 150 000 €. Quel est le ratio d’indépendance financière ?", reponse: 0.6, unite: "",
          etapes: ["Ratio = dettes financières ÷ capitaux propres.", "90 000 ÷ 150 000 = 0,6.", "Sans unité : 0,6. En dessous de 1 : l’entreprise est indépendante."] } },
      { titre: "À toi (2/2)", question: "Le ratio vaut 1,3. Que conclure ?", choix: ["L’entreprise est indépendante", "L’entreprise dépend surtout de ses emprunts"], bonne: 1,
        etapes: ["Le repère est 1.", "1,3 est au-dessus de 1 : ses dettes financières dépassent ses capitaux propres.", "Elle dépend surtout de ses emprunts."],
        variante: { question: "Le ratio vaut 0,8. Que conclure ?", choix: ["L’entreprise est indépendante", "L’entreprise dépend surtout de ses emprunts"], bonne: 0,
          etapes: ["Le repère est 1.", "0,8 est en dessous de 1 : ses dettes financières restent plus petites que ses capitaux propres.", "Elle est indépendante : elle peut encore emprunter."] } }
    ],
    retenir: ["Ratio d’indépendance financière = dettes financières ÷ capitaux propres (sans unité)", "Plus il est bas, plus l’entreprise est indépendante ; repère : en dessous de 1",
      "En pourcentage (× 100), l’annexe peut l’appeler « taux d’endettement »", "Un emprunt fait monter le ratio", "La formule et la limite de l’annexe passent avant tout"]
  },
  {
    id: "raisonnement", chap: "cejm-methode", court: "Le raisonnement juridique", duree: 4,
    titre: "Le raisonnement juridique : 5 étapes, toujours dans le même ordre",
    mots: ["problème juridique", "faits qualifiés", "qualifier", "règle", "application", "raisonnement", "conclusion", "argument"],
    ecrans: [
      { titre: "L’idée", texte: ["En CEJM, une question de droit ne demande pas ton avis. Elle demande un raisonnement en 5 étapes, toujours dans le même ordre.", "C’est ce que le correcteur cherche : si une étape manque, tu perds des points, même avec la bonne conclusion.", "Les 5 étapes : les faits qualifiés, le problème juridique, la règle de droit, l’application, la conclusion."] },
      { titre: "Un exemple : le comptoir de Sam", texte: ["Sam a commandé un comptoir pour sa boutique, à livrer le 1er mars. Le 2 mars, il écrit au vendeur pour exiger la livraison. Le comptoir arrive le 22 mars : pendant trois semaines, Sam a dû en louer un.", "1. Faits qualifiés : un acheteur et un vendeur ont conclu un contrat de vente ; le vendeur a livré avec trois semaines de retard. On remplace les noms par des mots du droit.", "2. Problème juridique : un vendeur qui livre en retard doit-il réparer le préjudice de l’acheteur ? C’est une question générale, sans les noms."] },
      { titre: "La suite de l’exemple", texte: ["3. Règle de droit : l’article 1231-1 du Code civil. Celui qui exécute son obligation en retard doit des dommages et intérêts, sauf en cas de force majeure. Il faut d’abord l’avoir mis en demeure, c’est-à-dire lui avoir demandé par écrit de s’exécuter (article 1231).", "4. Application : on vérifie chaque condition avec un fait du cas. Le vendeur devait livrer le 1er mars : c’est son obligation. Il a livré le 22 : c’est un retard. Sam l’a mis en demeure le 2 mars. Rien d’imprévisible ne l’a empêché de livrer : pas de force majeure. Sam a payé une location : c’est son préjudice.", "5. Conclusion : le vendeur doit réparer le préjudice de Sam, c’est-à-dire lui rembourser la location."] },
      { titre: "À toi (1/2)", question: "Lequel est un problème juridique bien posé ?", choix: ["Sam va-t-il être remboursé par le magasin Confort Plus ?", "Un vendeur qui livre en retard doit-il réparer le préjudice de l’acheteur ?"], bonne: 1, etapes: ["Un problème juridique est une question générale.", "On remplace les noms par la qualité des personnes : vendeur, acheteur, employeur, salarié.", "« Sam » et « Confort Plus » sont des noms : la bonne réponse est la question générale."], variante: {"question": "Lequel est un problème juridique bien posé ?", "choix": ["Un employeur peut-il licencier un salarié sans motif ?", "M. Dupont a-t-il eu raison de licencier Karim ?"], "bonne": 0, "etapes": ["Un problème juridique ne cite aucun nom.", "« M. Dupont » et « Karim » sont des noms : la deuxième question raconte le cas.", "La première est générale : un employeur, un salarié. C’est elle."]} },
      { titre: "À toi (2/2)", question: "Quelle étape vient juste après la règle de droit ?", choix: ["La conclusion", "L’application : vérifier chaque condition dans le cas"], bonne: 1, etapes: ["L’ordre : faits qualifiés, problème, règle, application, conclusion.", "Après la règle, on vérifie ses conditions avec les faits du cas : c’est l’application.", "La conclusion vient seulement après."], variante: {"question": "Quelle étape vient en premier ?", "choix": ["Les faits qualifiés", "La règle de droit"], "bonne": 0, "etapes": ["On commence toujours par les faits, dits avec des mots du droit.", "Puis viennent le problème, la règle et l’application.", "La conclusion ferme le raisonnement."]} },
      { titre: "Le piège", texte: ["Citer la règle sans l’appliquer : « l’article 1231-1 dit que…, donc le vendeur doit payer ». Il manque la vérification, condition par condition, avec les faits du cas.", "En économie et en management, le raisonnement change : une notion du cours, son explication, puis un fait précis du dossier (« selon l’annexe 2, … »)."] }
    ],
    retenir: ["Droit, en 5 étapes : faits qualifiés → problème juridique → règle → application → conclusion", "Faits qualifiés : les faits avec des mots du droit (vendeur, acheteur, employeur, salarié)", "Problème juridique : une question générale, sans les noms", "Application : chaque condition de la règle + le fait du cas qui la remplit", "Économie, management : une notion du cours + son explication + un fait précis du dossier"]
  },
  {
    id: "compte-rendu", chap: "anglais-cr", court: "Le compte rendu", duree: 4,
    titre: "Le compte rendu : comprendre l’article avant d’écrire",
    mots: ["compte rendu", "thème", "however", "therefore", "although", "according", "présentation", "traduction", "titre"],
    ecrans: [
      { titre: "L’idée", texte: ["Au BTS, tu lis un document en anglais et tu écris en français ce qu’il dit : c’est le compte rendu.", "Ce n’est pas une traduction mot à mot, et ce n’est pas ton avis. Ce sont les idées du texte, avec tes mots, dans l’ordre.", "La méthode : 1. trouver le thème ; 2. repérer les mots de liaison ; 3. écrire les idées en français."] },
      { titre: "1. Trouver le thème", texte: ["Regarde le titre, puis cherche les mots qui reviennent souvent.", "Exemple : « Working from home: why employees want to keep it ». Dans le texte reviennent : working from home, remote work, office, employees.", "Le thème : le télétravail, et pourquoi les salariés veulent le garder."] },
      { titre: "2. Les mots de liaison", texte: ["Ces petits mots disent comment les idées s’enchaînent. However = cependant : une idée opposée arrive. Therefore = donc : une conséquence arrive. Although = bien que. According to = selon.", "Dans l’article : « According to many employees, working from home saves time. However, some managers worry about team spirit. Therefore, several companies ask staff to come to the office on fixed days. »"] },
      { titre: "3. Écrire en français, avec tes mots", texte: ["Selon de nombreux salariés, le télétravail fait gagner du temps. Cependant, certains managers craignent pour l’esprit d’équipe. C’est pourquoi plusieurs entreprises imposent des jours fixes au bureau.", "Avant ces idées, une phrase de présentation : la nature (un article), la source (le journal), l’auteur, la date et le thème."] },
      { titre: "À toi (1/2)", question: "Titre : « Why young people are leaving big cities ». Les mots qui reviennent : cities, rent, countryside, small towns. Quel est le thème ?", choix: ["Les jeunes qui quittent les grandes villes pour la campagne", "Les jeunes qui partent en vacances à la campagne"], bonne: 0, etapes: ["Le titre : « leaving big cities » veut dire « quitter les grandes villes ».", "Les mots qui reviennent : rent (le loyer), countryside (la campagne), small towns (les petites villes).", "Le thème : les jeunes qui quittent les grandes villes. Rien ne parle de vacances."], variante: {"question": "Titre : « Electric cars: are they really cheaper? ». Les mots qui reviennent : price, battery, charging, cost. Quel est le thème ?", "choix": ["Le prix des voitures électriques", "La vitesse des voitures électriques"], "bonne": 0, "etapes": ["Le titre : « are they really cheaper? » veut dire « sont-elles vraiment moins chères ? ».", "Les mots qui reviennent : price (le prix), cost (le coût), battery (la batterie), charging (la recharge).", "Le thème : le coût des voitures électriques, pas leur vitesse."]} },
      { titre: "À toi (2/2)", question: "« Remote work saves time. However, some managers worry about team spirit. » Que veut dire « however » ?", choix: ["Donc", "Cependant"], bonne: 1, etapes: ["Avant : le télétravail fait gagner du temps, une idée positive.", "Après : des managers s’inquiètent, une idée opposée.", "However annonce l’opposition : cependant."], variante: {"question": "« Many managers worry about team spirit. Therefore, companies ask staff to come on fixed days. » Que veut dire « therefore » ?", "choix": ["Donc, c’est pourquoi", "Cependant"], "bonne": 0, "etapes": ["Avant : les managers s’inquiètent, c’est la cause.", "Après : les entreprises imposent des jours fixes, c’est la conséquence.", "Therefore annonce la conséquence : donc."]} },
      { titre: "Le piège", texte: ["Se tromper de thème, et tout le compte rendu part dans le mauvais sens. Dans ton BTS blanc, « four-day week » (la semaine de quatre jours) a été compris comme « travailler le week-end ».", "Avant d’écrire, vérifie le thème avec le titre et les mots qui reviennent. Si un mot te bloque, le reste de la phrase aide souvent à le deviner."] }
    ],
    retenir: ["Compte rendu : les idées du texte, en français, avec tes mots, dans l’ordre ; ni traduction mot à mot, ni avis", "Présentation : nature, source, auteur, date, thème", "Thème : le titre + les mots qui reviennent", "However = cependant ; therefore = donc ; although = bien que ; according to = selon"]
  },
  {
    id: "epreuve-cge", chap: "cge-epreuve", court: "L’épreuve de CGE", duree: 4,
    titre: "L’épreuve de CGE : deux parties, une méthode pour chacune",
    mots: ["corpus", "essai", "citation", "paragraphe", "introduction", "problématique", "accroche", "épreuve", "vrai du faux"],
    ecrans: [
      { titre: "L’idée", texte: ["L’épreuve dure 3 heures, le mardi 11 mai 2027 au matin. Elle a deux parties, chacune sur 10 points.", "Partie 1 : des questions sur un corpus, c’est-à-dire des textes ou des images sur le thème de l’année. Partie 2 : un essai, sur un sujet au choix parmi deux.", "Le thème de 2027 : « Le vrai du faux ». Comment reconnaître le vrai du faux, et ce que le faux peut aussi apporter (l’art, la fiction)."] },
      { titre: "Partie 1 : répondre sur le corpus", texte: ["Une réponse complète a trois morceaux : une phrase qui répond, une courte citation entre guillemets, puis ton explication.", "Exemple. Document (inventé pour l’exercice) : « Une photo truquée fait le tour du monde en une heure ; le démenti, lui, met des jours à arriver. »", "Question : pourquoi le faux circule-t-il plus vite que le vrai ?", "Réponse : le faux circule plus vite parce qu’il se partage en un clic, alors que le vérifier prend du temps : « le démenti, lui, met des jours à arriver ». Quand la vérité arrive, beaucoup de gens ont déjà vu le faux."] },
      { titre: "Partie 2 : l’essai", texte: ["L’introduction : une accroche (un fait qui attire l’attention), le sujet, la problématique (le sujet transformé en vraie question), l’annonce du plan.", "Chaque paragraphe : un argument (ton idée), son explication, un exemple précis (une œuvre, un film, un fait daté).", "Exemple de paragraphe : une rumeur peut finir par paraître vraie, parce qu’on la lit partout. En 2020, de fausses informations reliant la 5G au Covid-19 ont circulé sur les réseaux sociaux."] },
      { titre: "À toi (1/2)", question: "Question sur le document : « Pourquoi le faux circule-t-il plus vite que le vrai ? » Quelle réponse est complète ?", choix: ["Le faux va plus vite.", "Le faux circule plus vite, car le vérifier prend du temps : « le démenti, lui, met des jours à arriver »."], bonne: 1, etapes: ["Une réponse complète : une phrase qui répond, une courte citation, ton explication.", "« Le faux va plus vite » répond, mais sans citation ni explication.", "La deuxième a les trois morceaux."], variante: {"question": "Question : « Selon le document, que risque-t-on à partager une photo sans vérifier ? » Quelle réponse est complète ?", "choix": ["On risque de diffuser une fausse information très vite : la photo « fait le tour du monde en une heure », bien avant le démenti.", "On risque des choses graves."], "bonne": 0, "etapes": ["On cherche les trois morceaux : réponse, citation, explication.", "La première répond, cite le document entre guillemets et explique.", "La deuxième est trop vague : ni citation, ni explication."]} },
      { titre: "À toi (2/2)", question: "Quel paragraphe d’essai est complet ?", choix: ["Le faux n’est pas toujours mauvais. Il y a plein d’exemples.", "Le faux peut faire réfléchir : un roman invente une histoire pour parler du réel. Dans Le Petit Prince (1943), Saint-Exupéry invente un enfant venu d’une autre planète pour parler de l’amitié."], bonne: 1, etapes: ["Un paragraphe : un argument, son explication, un exemple précis.", "Le premier donne une idée, mais sans explication ni exemple précis.", "Le second a l’idée, l’explication (inventer pour parler du réel) et un exemple précis (une œuvre, un auteur, une date)."], variante: {"question": "Quel paragraphe d’essai est complet ?", "choix": ["Les images peuvent tromper, car une photo truquée ressemble à une vraie. En 2023, une fausse photo du pape en doudoune blanche, créée par une intelligence artificielle, a fait le tour du monde.", "Les images peuvent tromper, c’est mon avis."], "bonne": 0, "etapes": ["On cherche : un argument, son explication, un exemple précis.", "Le premier a les trois : l’idée, la raison (une photo truquée ressemble à une vraie), un fait daté (2023).", "Le second donne seulement un avis."]} },
      { titre: "Le piège", texte: ["Recopier un long passage au lieu de répondre : une citation, c’est quelques mots entre guillemets, pas un paragraphe.", "Passer trop de temps sur le corpus : l’essai compte autant, 10 points. Garde-lui au moins 1 h 30."] }
    ],
    retenir: ["3 heures, deux parties sur 10 : les questions sur le corpus, puis l’essai (un sujet au choix parmi deux)", "Thème 2027 : « Le vrai du faux »", "Réponse sur le corpus : une phrase qui répond + une courte citation + ton explication", "Introduction : accroche, sujet, problématique, annonce du plan", "Paragraphe : un argument + son explication + un exemple précis (œuvre, auteur, date)"]
  }
];
