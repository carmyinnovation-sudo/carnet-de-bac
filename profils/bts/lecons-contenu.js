/* ============================================================
   MINI-LEÇONS DU CARNET DE BTS (contenu ; le mécanisme est src/lecons.js)
   Écrites pour une élève qui ne connaît pas encore le cours : mots de tous les jours, chaque mot
   technique expliqué dans la même phrase, un exemple chiffré (la boutique de Sam, inventée),
   un calcul à faire soi-même avec le pas à pas, le piège, puis « à retenir ».
   Choisies d'après ses « pas compris » des 10, 13 et 20 décembre 2026 (trésorerie et signe moins,
   EBE, valeur ajoutée, CAF, ratio d'indépendance financière).
   Écran : { titre, texte: [...], lignes: [[libellé, montant]...], question, reponse, etapes, choix, bonne }
   ============================================================ */
const LECONS = [
  {
    id: "tresorerie", chap: "sfd-bilan", court: "FRNG, BFR, trésorerie", duree: 4,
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
      { titre: "Le piège du signe moins", texte: [
        "Parfois le BFR est négatif : les clients paient tout de suite et l’entreprise paie ses fournisseurs plus tard. L’activité ne bloque pas d’argent, elle en apporte.",
        "Trésorerie nette = FRNG − BFR. Avec un FRNG de 30 000 € et un BFR de −5 000 € : 30 000 − (−5 000).",
        "Enlever un nombre négatif, c’est ajouter. Si on t’enlève une dette de 5 €, tu as 5 € de plus.",
        "Donc 30 000 − (−5 000) = 30 000 + 5 000 = 35 000 €."] },
      { titre: "À toi (1/2)", question: "FRNG = 50 000 € ; BFR = −8 000 €. Quelle est la trésorerie nette ?", reponse: 58000, unite: "€",
        etapes: ["Trésorerie nette = FRNG − BFR.", "Le BFR est négatif : moins un nombre négatif, c’est plus.", "50 000 + 8 000 = 58 000 €."],
        variante: { question: "FRNG = 45 000 € ; BFR = −6 000 €. Quelle est la trésorerie nette ?", reponse: 51000, unite: "€",
          etapes: ["Trésorerie nette = FRNG − BFR.", "Le BFR est négatif : moins un nombre négatif, c’est plus.", "45 000 + 6 000 = 51 000 €."] } },
      { titre: "À toi (2/2)", question: "FRNG = 20 000 € ; BFR = 26 000 €. Quelle est la trésorerie nette ?", reponse: -6000, unite: "€",
        etapes: ["Trésorerie nette = FRNG − BFR.", "20 000 − 26 000 : on enlève plus qu’on n’a, le résultat est négatif.", "26 000 − 20 000 = 6 000, donc la trésorerie nette vaut −6 000 € : l’entreprise vit à découvert."],
        variante: { question: "FRNG = 15 000 € ; BFR = 24 000 €. Quelle est la trésorerie nette ?", reponse: -9000, unite: "€",
          etapes: ["Trésorerie nette = FRNG − BFR.", "15 000 − 24 000 : on enlève plus qu’on n’a, le résultat est négatif.", "24 000 − 15 000 = 9 000, donc la trésorerie nette vaut −9 000 € : l’entreprise vit à découvert."] } }
    ],
    retenir: ["FRNG = ressources stables − emplois stables", "BFR = stocks + créances clients − dettes fournisseurs (en simplifiant)", "Trésorerie nette = FRNG − BFR",
      "Trésorerie nette négative : l’entreprise vit à découvert, elle dépend de la banque à court terme", "Moins un nombre négatif = plus : 30 000 − (−5 000) = 35 000"]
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
  }
];
