/* ============================================================
   BANQUE DE CAS (missions du soir)
   Entreprises, chiffres et articles inventés pour le carnet, dans le
   style des sujets de BTS GPME. Chaque cas a sa consigne, ses annexes,
   les attendus du correcteur et un corrigé possible : ils ne
   s’affichent qu’après la copie de l’élève.
   type : calcul · redaction · processus · cejm · anglais-cr · anglais-mail
   ============================================================ */
const DOCUMENTS = [
  /* ---------------- Calculs financiers ---------------- */
  {
    id: "cas-ponthieu-bilan", type: "calcul", chap: "sfd-bilan",
    titre: "SARL Ponthieu : l’équilibre du bilan",
    entreprise: "SARL Ponthieu, grossiste en fournitures de bureau (14 salariés)",
    consigne: "À partir du bilan fonctionnel, calculez le FRNG, le BFR et la trésorerie nette, puis interprétez la situation pour le gérant.",
    annexe: [
      ["Emplois stables", "410 000 €"], ["Ressources stables", "482 000 €"],
      ["Actif circulant hors trésorerie", "96 500 €"], ["Passif circulant hors trésorerie", "71 000 €"],
      ["Trésorerie active", "46 500 €"], ["Trésorerie passive", "0 €"]
    ],
    champs: [
      { id: "frng", label: "FRNG", valeur: 72000, formule: "Ressources stables − emplois stables = 482 000 − 410 000",
        lire: {"signe": "bon", "pourquoi": "Il est positif : l’argent durable de la SARL Ponthieu paie tous ses locaux et son matériel, et il reste 72 000 € pour faire tourner l’activité.", "alors": "Le gérant n’a pas besoin de crédits à court terme pour ce qu’il garde longtemps : la base de son équilibre financier est solide.", "debut": "Le FRNG est positif (72 000 €) : "} },
      { id: "bfr", label: "BFR", valeur: 25500, formule: "Actif circulant hors trésorerie − passif circulant hors trésorerie = 96 500 − 71 000",
        lire: {"signe": "normal", "pourquoi": "Il est positif, comme chez presque tous les grossistes : la SARL Ponthieu garde du stock de fournitures et laisse du temps à ses clients pour payer. Ce n’est pas mauvais en soi : ce qui compte, c’est que le FRNG le couvre. Ici, 72 000 € de FRNG couvrent largement 25 500 € de BFR.", "alors": "Le gérant doit surveiller son stock et les délais de paiement de ses clients : si le BFR grossit plus vite que le FRNG, la trésorerie baissera.", "debut": "Le BFR est positif (25 500 €) : "} },
      { id: "tn", label: "Trésorerie nette", valeur: 46500, formule: "FRNG − BFR = 72 000 − 25 500 (et trésorerie active − passive = 46 500 − 0)",
        lire: {"signe": "bon", "pourquoi": "Elle est positive : une fois le BFR payé par le FRNG, il reste 46 500 € sur le compte en banque (72 000 − 25 500). L’entreprise a de l’argent d’avance : elle ne vit pas à découvert.", "alors": "Le gérant peut payer ses dépenses sans découvert, donc sans payer d’intérêts à la banque, et il pourrait financer une partie d’un prochain investissement.", "debut": "La trésorerie nette est positive (46 500 €) : "} }
    ],
    attendus: [
      "FRNG positif (72 000 €) : les ressources stables financent toutes les immobilisations et dégagent un surplus",
      "BFR positif (25 500 €) : le cycle d’exploitation a besoin d’être financé (stocks, crédit clients)",
      "Le FRNG couvre largement le BFR : trésorerie nette positive de 46 500 €",
      "Conclusion : équilibre financier sain ; la trésorerie pourrait financer une partie d’un investissement"
    ],
    corrige: "Le FRNG est positif (72 000 €) : les ressources stables de la SARL Ponthieu financent la totalité de ses immobilisations et il reste 72 000 € pour financer l’exploitation. Le BFR est positif (25 500 €) : comme tout grossiste, l’entreprise finance des stocks et le crédit accordé à ses clients. Ce besoin est entièrement couvert par le FRNG, ce qui laisse une trésorerie nette positive de 46 500 €. L’équilibre financier est donc sain : l’entreprise ne dépend pas du découvert bancaire et pourrait autofinancer une partie de ses prochains investissements.",
    conclure: {"question": "La situation financière de la SARL Ponthieu est…", "choix": ["Saine", "Fragile", "Dangereuse"], "bonne": 0, "pourquoi": "Les trois résultats vont dans le bon sens. Le FRNG est positif et couvre largement le BFR, et il reste de la trésorerie : l’équilibre financier est respecté.", "conseil": ["Garder sa trésorerie pour financer une partie d’un prochain investissement", "Demander tout de suite un découvert à la banque", "Vendre une partie de ses locaux pour avoir plus d’argent"], "pourquoiConseil": "Avec 46 500 € d’avance, l’entreprise n’a pas besoin de la banque à court terme : un découvert lui coûterait des intérêts pour rien, et vendre ses locaux ferait baisser son FRNG.", "debut": "La situation financière de la SARL Ponthieu est saine : "}
  },
  {
    id: "cas-ferrand-sig", type: "calcul", chap: "sfd-sig",
    titre: "Garage Ferrand : SIG et CAF",
    entreprise: "SAS Garage Ferrand, réparation automobile et vente de pièces (9 salariés)",
    consigne: "Calculez les soldes intermédiaires de gestion demandés et la capacité d’autofinancement, puis expliquez ce qu’ils montrent.",
    annexe: [
      ["Ventes de marchandises (pièces)", "180 000 €"], ["Achats de marchandises", "120 000 €"],
      ["Variation de stock de marchandises (stock initial − stock final)", "−5 000 €"], ["Production vendue (réparations)", "260 000 €"],
      ["Achats de matières et autres charges externes", "95 000 €"], ["Impôts et taxes", "8 000 €"],
      ["Charges de personnel", "150 000 €"], ["Dotations aux amortissements", "22 000 €"],
      ["Charges financières (intérêts)", "4 000 €"], ["Impôt sur les bénéfices", "9 000 €"]
    ],
    champs: [
      { id: "mc", label: "Marge commerciale", valeur: 65000, formule: "180 000 − (120 000 − 5 000) = 180 000 − 115 000",
        lire: {"signe": "bon", "pourquoi": "Elle est positive : le garage revend ses pièces plus cher qu’il ne les paie. Sur 180 000 € de pièces vendues, il garde 65 000 € une fois le coût des pièces payé.", "alors": "La vente de pièces rapporte : elle complète bien l’activité principale, la réparation.", "debut": "La marge commerciale est positive (65 000 €) : "} },
      { id: "va", label: "Valeur ajoutée", valeur: 230000, formule: "65 000 + 260 000 − 95 000",
        lire: {"signe": "bon", "pourquoi": "Le garage crée 230 000 € de richesse, surtout grâce aux réparations (260 000 € vendus) : c’est le cœur de son métier.", "alors": "Cette richesse sert ensuite à payer les salariés, l’État et les banques, et ce qui reste fait le bénéfice.", "debut": "La valeur ajoutée est de 230 000 € : "} },
      { id: "ebe", label: "EBE", valeur: 72000, formule: "230 000 − 8 000 − 150 000",
        lire: {"signe": "bon", "pourquoi": "Il est positif : une fois payés les salariés (150 000 €) et les impôts et taxes (8 000 €), le métier rapporte encore 72 000 €. Les salaires prennent près des deux tiers de la valeur ajoutée, ce qui est normal dans un garage où le travail est fait à la main.", "alors": "Le métier est rentable en lui-même : le garage peut payer l’usure de son matériel et les intérêts de ses emprunts.", "debut": "L’EBE est positif (72 000 €) : "} },
      { id: "re", label: "Résultat d’exploitation", valeur: 50000, formule: "72 000 − 22 000",
        lire: {"signe": "bon", "pourquoi": "Il est positif : même en comptant l’usure du matériel (22 000 €), l’activité normale du garage rapporte 50 000 €.", "alors": "Le garage gagne de l’argent avec son métier, avant même de parler de ses emprunts et de l’impôt.", "debut": "Le résultat d’exploitation est positif (50 000 €) : "} },
      { id: "res", label: "Résultat de l’exercice", valeur: 37000, formule: "50 000 − 4 000 (charges financières) − 9 000 (impôt)",
        lire: {"signe": "bon", "pourquoi": "C’est un bénéfice : après les intérêts (4 000 €) et l’impôt (9 000 €), il reste 37 000 €. L’entreprise est rentable.", "alors": "Ce bénéfice peut rester dans l’entreprise pour la renforcer, ou être versé en partie aux associés.", "debut": "Le résultat de l’exercice est un bénéfice de 37 000 € : "} },
      { id: "caf", label: "CAF", valeur: 59000, formule: "Résultat + dotations = 37 000 + 22 000",
        lire: {"signe": "bon", "pourquoi": "Elle est positive : l’activité a rapporté 59 000 € que le garage garde pour lui (le bénéfice, plus l’usure du matériel, qui n’est pas sortie du compte en banque).", "alors": "Avec 59 000 € par an, le gérant peut rembourser ses emprunts ou racheter du matériel sans aller voir la banque.", "debut": "La CAF est positive (59 000 €) : "} }
    ],
    attendus: [
      "La valeur ajoutée (230 000 €) vient surtout des réparations : c’est le cœur du métier",
      "Les charges de personnel absorbent une grande part de la valeur ajoutée (150 000 € sur 230 000 €)",
      "Le résultat est positif (37 000 €) : l’entreprise est rentable",
      "La CAF (59 000 €) permet de financer des investissements ou de rembourser des emprunts"
    ],
    corrige: "Le garage crée une valeur ajoutée de 230 000 €, surtout grâce à son activité de réparation (260 000 €). Les charges de personnel en absorbent près des deux tiers, ce qui est normal pour une activité de main-d’œuvre, et laissent un EBE de 72 000 €. Après les amortissements, les intérêts et l’impôt, le résultat reste positif : 37 000 €. La CAF de 59 000 € montre que l’activité dégage chaque année de quoi rembourser des emprunts ou autofinancer du matériel.",
    conclure: {"question": "L’activité du garage Ferrand est…", "choix": ["Rentable", "Tout juste à l’équilibre", "En perte"], "bonne": 0, "pourquoi": "Tous les soldes sont positifs, du métier (EBE) jusqu’au bénéfice final, et la CAF permet de financer du matériel sans emprunter.", "conseil": ["Garder une partie de la CAF pour remplacer le matériel qui s’use", "Licencier des mécaniciens pour baisser les charges de personnel", "Arrêter la vente de pièces"], "pourquoiConseil": "Le matériel s’use (22 000 € par an) : la CAF permet de le remplacer sans emprunter. Les mécaniciens créent la richesse du garage, et la vente de pièces rapporte une marge.", "debut": "L’activité du garage Ferrand est rentable : "}
  },
  {
    id: "cas-lemaire-bilan", type: "calcul", chap: "sfd-bilan",
    titre: "Boulangerie Lemaire : un FRNG négatif",
    entreprise: "EURL Boulangerie Lemaire (5 salariés), clients payés comptant",
    consigne: "Calculez le FRNG, le BFR et la trésorerie nette. Expliquez pourquoi la trésorerie reste positive malgré un FRNG négatif, et le risque que cela représente.",
    annexe: [
      ["Emplois stables", "300 000 €"], ["Ressources stables", "260 000 €"],
      ["Actif circulant hors trésorerie", "30 000 €"], ["Passif circulant hors trésorerie", "85 000 €"],
      ["Trésorerie active", "15 000 €"], ["Trésorerie passive", "0 €"]
    ],
    champs: [
      { id: "frng", label: "FRNG", valeur: -40000, formule: "260 000 − 300 000",
        lire: {"signe": "alerte", "pourquoi": "Il est négatif : l’argent durable de la boulangerie ne suffit pas à payer ses locaux et son matériel. Il manque 40 000 €, payés avec de l’argent à court terme. C’est contraire à l’équilibre financier.", "alors": "La boulangerie devrait renforcer son argent durable : un emprunt à long terme ou un apport des associés.", "debut": "Le FRNG est négatif (−40 000 €) : "} },
      { id: "bfr", label: "BFR", valeur: -55000, formule: "30 000 − 85 000",
        lire: {"signe": "bon", "pourquoi": "Il est négatif : les clients paient tout de suite, alors que la boulangerie paie ses fournisseurs plus tard. Son activité ne bloque pas d’argent : elle lui en apporte, 55 000 €.", "alors": "C’est une force, mais elle dépend des fournisseurs : s’ils demandent à être payés plus vite, ces 55 000 € disparaissent.", "debut": "Le BFR est négatif (−55 000 €) : "} },
      { id: "tn", label: "Trésorerie nette", valeur: 15000, formule: "FRNG − BFR = −40 000 − (−55 000) = −40 000 + 55 000",
        lire: {"signe": "bon", "pourquoi": "Elle est positive, donc pas de découvert aujourd’hui. Mais elle n’existe que grâce au BFR négatif : −40 000 − (−55 000) = 15 000 €. Sans les fournisseurs payés plus tard, elle serait négative.", "alors": "La boulangerie peut payer ses dépenses aujourd’hui, mais elle ne doit pas dépenser cette trésorerie pour investir : elle peut disparaître vite.", "debut": "La trésorerie nette est positive (15 000 €) : "} }
    ],
    attendus: [
      "FRNG négatif : une partie des immobilisations (40 000 €) est financée par des ressources à court terme",
      "BFR négatif (−55 000 €) : clients payés comptant, fournisseurs payés plus tard ; le cycle d’exploitation apporte de l’argent",
      "La trésorerie est positive (15 000 €) seulement grâce au BFR négatif",
      "Risque : si les fournisseurs exigent d’être payés plus vite ou si l’activité baisse, la trésorerie devient négative ; il faudrait renforcer les ressources stables (emprunt à long terme, apport)"
    ],
    corrige: "Le FRNG est négatif (−40 000 €) : les ressources stables ne suffisent pas à financer les immobilisations, une partie est financée par des dettes à court terme. Mais la boulangerie a un BFR négatif (−55 000 €) : ses clients paient comptant alors qu’elle paie ses fournisseurs plus tard. Ce décalage lui apporte 55 000 €, ce qui laisse une trésorerie positive de 15 000 €. La situation est fragile : si les fournisseurs raccourcissent leurs délais ou si les ventes baissent, la trésorerie deviendra négative. Il faudrait renforcer les ressources stables, par exemple par un emprunt à long terme ou un apport en capital.",
    conclure: {"question": "La situation financière de la boulangerie Lemaire est…", "choix": ["Saine", "Fragile", "Dangereuse"], "bonne": 1, "pourquoi": "Il y a de la trésorerie aujourd’hui, mais le FRNG est négatif et la trésorerie ne tient que grâce aux fournisseurs payés plus tard : c’est fragile, pas encore dangereux. S’ils raccourcissent leurs délais ou si les ventes baissent, elle deviendra négative.", "conseil": ["Renforcer l’argent durable : un emprunt à long terme ou un apport des associés", "Acheter un nouveau four avec la trésorerie", "Payer les fournisseurs plus vite pour leur faire plaisir"], "pourquoiConseil": "Un emprunt long ou un apport ferait remonter le FRNG. Dépenser la trésorerie ou payer les fournisseurs plus vite la ferait passer dans le négatif.", "debut": "La situation financière de la boulangerie Lemaire est fragile : "}
  },
  {
    id: "cas-vasseur-ratios", type: "calcul", chap: "sfd-ratios",
    titre: "Électricité Vasseur : trois ratios",
    entreprise: "SARL Électricité Vasseur, Niort (6 salariés)",
    consigne: "Calculez le ratio d’indépendance financière, le taux de profitabilité et le délai moyen de paiement des clients. Comparez-les au secteur et concluez.",
    annexe: [
      ["Capitaux propres", "210 000 €"], ["Dettes financières (emprunts)", "126 000 €"],
      ["Résultat de l’exercice", "24 000 €"], ["Chiffre d’affaires HT", "480 000 €"],
      ["Chiffre d’affaires TTC", "576 000 €"], ["Créances clients TTC", "64 000 €"],
      ["Moyennes du secteur", "indépendance financière 0,9 · profitabilité 4 % · délai clients 45 jours"]
    ],
    champs: [
      { id: "indep", label: "Indépendance financière (sans unité)", valeur: 0.6, tolerance: 0.005, sansUnite: true, formule: "Dettes financières / capitaux propres = 126 000 / 210 000",
        lire: {"signe": "bon", "pourquoi": "0,6, c’est moins que 1 et moins que le secteur (0,9) : l’entreprise doit aux banques bien moins que l’argent de ses propriétaires. Elle reste indépendante.", "alors": "Le gérant peut encore emprunter s’il a un projet : les banques lui prêteront plus facilement.", "debut": "Le ratio d’indépendance financière est de 0,6 : "} },
      { id: "profit", label: "Taux de profitabilité (en %)", valeur: 5, tolerance: 0.05, formule: "Résultat / CA HT × 100 = 24 000 / 480 000 × 100",
        lire: {"signe": "bon", "pourquoi": "5 % : sur 100 € de ventes, l’entreprise garde 5 € de bénéfice, mieux que le secteur (4 €).", "alors": "Elle est plus rentable que ses concurrents : elle peut garder une partie de ce bénéfice pour investir.", "debut": "Le taux de profitabilité est de 5 % : "} },
      { id: "delai", label: "Délai clients (en jours)", valeur: 40, tolerance: 0.5, formule: "Créances clients TTC / CA TTC × 360 = 64 000 / 576 000 × 360",
        lire: {"signe": "bon", "pourquoi": "40 jours : ses clients la paient plus vite que dans le secteur (45 jours). L’argent reste moins longtemps bloqué chez eux.", "alors": "Son BFR reste plus petit : il lui faut moins d’argent pour faire tourner l’activité. Le gérant doit garder ce suivi des paiements.", "debut": "Le délai moyen de paiement des clients est de 40 jours : "} }
    ],
    attendus: [
      "Indépendance financière 0,6 (sans %) : en dessous de 1 et du secteur (0,9), les dettes financières restent bien plus petites que les capitaux propres : l’entreprise est indépendante et peut encore emprunter",
      "Profitabilité 5 % : meilleure que le secteur (4 %)",
      "Délai clients 40 jours : plus court que le secteur (45 jours), bon pour la trésorerie",
      "Conclusion : entreprise saine, rentable et indépendante"
    ],
    corrige: "Le ratio d’indépendance financière est de 0,6 : les dettes financières ne représentent que 60 % des capitaux propres, moins que la moyenne du secteur (0,9). L’entreprise est indépendante et garde une capacité d’emprunt. Sa profitabilité (5 %) dépasse celle du secteur (4 %) : sur 100 € de ventes, elle garde 5 € de bénéfice. Ses clients la paient en 40 jours, plus vite que la moyenne du secteur (45 jours), ce qui limite son besoin en fonds de roulement. La situation financière est donc saine sur les trois points.",
    conclure: {"question": "La situation de l’entreprise Vasseur est…", "choix": ["Saine", "Fragile", "Dangereuse"], "bonne": 0, "pourquoi": "Sur les trois ratios, l’entreprise fait mieux que le secteur. Elle est indépendante, plus rentable, et payée plus vite.", "conseil": ["Profiter de sa capacité d’emprunt pour un projet utile, par exemple un véhicule", "Laisser 90 jours à ses clients pour en attirer plus", "Rembourser tous ses emprunts d’un coup avec sa trésorerie"], "pourquoiConseil": "L’entreprise peut encore emprunter sans perdre son indépendance. Laisser 90 jours aux clients bloquerait de l’argent, et vider sa trésorerie la mettrait en difficulté.", "debut": "La situation de l’entreprise Vasseur est saine : "}
  },

  /* ---------------- Rédaction professionnelle ---------------- */
  {
    id: "cas-vasseur-facebook", type: "redaction", chap: "sfd-com",
    titre: "Électricité Vasseur : la rubrique « À propos »",
    entreprise: "SARL Électricité Vasseur, Niort",
    consigne: "Rédigez la rubrique « À propos » de la page Facebook d’Électricité Vasseur, en mettant en valeur ses atouts. Vous vous appuierez sur l’annexe 2 ; l’annexe 1 vous montre la forme attendue.",
    annexe: [
      ["Annexe 1 · Exemple (autre entreprise)", "« La Boulange de Marie — Boulangerie artisanale depuis 1998. Pains au levain, viennoiseries maison. 4 place du Marché, 17000 La Rochelle. Du mardi au dimanche, 6 h 30 – 19 h. »"],
      ["Annexe 2 · Électricité Vasseur", "Électricien à Niort depuis 2009 ; équipe de 6 salariés. Installation et rénovation électrique, bornes de recharge pour voitures électriques, dépannage 7 j/7. Devis gratuit sous 48 h. Entreprise certifiée RGE. 12 rue des Tanneurs, 79000 Niort · 05 49 00 00 00 · contact@electricite-vasseur.fr. Bureau ouvert du lundi au vendredi, 8 h – 18 h."]
    ],
    verifs: [
      { q: "De quelle entreprise parle ta rubrique ?", r: "Électricité Vasseur", p: ["La Boulange de Marie", "Les deux entreprises"] },
      { q: "À quoi sert l’annexe 1 ?", r: "À montrer la forme : je n’en reprends aucune information", p: ["À donner les informations à recopier", "À donner les horaires"] }
    ],
    attendus: [
      "Toutes les informations viennent de l’annexe 2, aucune de la Boulange de Marie",
      "L’activité est précise : installation, rénovation, bornes de recharge, dépannage",
      "Les atouts sont mis en valeur : dépannage 7 j/7, devis gratuit sous 48 h, certification RGE, entreprise locale depuis 2009",
      "Coordonnées et horaires exacts, rien d’inventé",
      "Un ton accueillant et court, adapté à Facebook"
    ],
    corrige: "Électricité Vasseur — Votre électricien à Niort depuis 2009. Notre équipe de 6 professionnels s’occupe de vos installations et rénovations électriques, et installe des bornes de recharge pour voitures électriques. Une panne ? Nous intervenons 7 jours sur 7. Devis gratuit sous 48 h. Entreprise certifiée RGE. 📍 12 rue des Tanneurs, 79000 Niort · 📞 05 49 00 00 00 · ✉️ contact@electricite-vasseur.fr · Bureau ouvert du lundi au vendredi, 8 h – 18 h (dépannage 7 j/7)."
  },
  {
    id: "cas-metzger-avis", type: "redaction", chap: "sfd-com",
    titre: "Maçonnerie Metzger : facture et avis Google",
    entreprise: "SARL Alain Metzger, maçonnerie, Delme (57)",
    consigne: "M. Claude Dubois vient de faire construire sa terrasse. Rédigez le courriel qui accompagne la facture n° 2713 et l’invite à laisser un avis Google.",
    annexe: [
      ["Client", "M. Claude Dubois · claude.dubois@exemple.fr · terrasse en pierre terminée le 12 octobre"],
      ["Facture", "n° 2713 du 15 octobre, jointe au courriel"],
      ["Lien direct vers la page d’avis Google", "[lien à compléter]"],
      ["Expéditeur", "l’assistant(e) de gestion · 03 87 00 00 00"]
    ],
    verifs: [
      { q: "Quels éléments la consigne exige-t-elle ?", r: "La facture en pièce jointe et l’invitation à laisser un avis Google", p: ["Seulement la facture", "Un devis pour un nouveau chantier"] }
    ],
    attendus: [
      "Un objet précis (facture n° 2713, terrasse)",
      "Une formule d’appel et une formule de politesse adaptées",
      "La facture annoncée en pièce jointe avec son numéro",
      "Un remerciement pour sa confiance",
      "La demande d’avis qui nomme Google, dit à quoi sert l’avis et donne le lien direct",
      "Une proposition de rester disponible, une signature avec la fonction"
    ],
    corrige: "Objet : Votre facture n° 2713 – terrasse\n\nBonjour Monsieur Dubois,\n\nNous vous remercions de nous avoir confié la construction de votre terrasse. Vous trouverez en pièce jointe la facture n° 2713 du 15 octobre.\n\nVotre avis compte beaucoup pour nous : il aide d’autres particuliers de la région à nous choisir en confiance. Si vous êtes satisfait de notre travail, pourriez-vous prendre une minute pour le partager sur Google ? Il suffit de cliquer sur ce lien : [lien à compléter].\n\nNous restons à votre disposition pour toute question.\n\nBien cordialement,\n\nL’assistant(e) de gestion\nSARL Alain Metzger – Maçonnerie\n03 87 00 00 00"
  },
  {
    id: "cas-ponthieu-note", type: "redaction", chap: "sfd-ratios",
    titre: "SARL Ponthieu : note au gérant",
    entreprise: "SARL Ponthieu, grossiste en fournitures de bureau",
    consigne: "Le gérant, M. Ponthieu, envisage un nouvel emprunt de 80 000 € pour agrandir son entrepôt. Rédigez une note qui présente la situation financière et lui donne votre avis sur ce projet.",
    annexe: [
      ["Taux de profitabilité", "4,2 % en N-1 → 2,1 % en N (secteur : 3,5 %)"],
      ["Ratio d’indépendance financière (dettes financières / capitaux propres)", "0,64 en N-1 → 1,08 en N"],
      ["Délai moyen de paiement des clients", "38 jours en N-1 → 52 jours en N (secteur : 40 jours)"]
    ],
    verifs: [
      { q: "Quel support la consigne demande-t-elle ?", r: "Une note au gérant", p: ["Un courriel à un client", "Un tableau seul"] }
    ],
    attendus: [
      "L’en-tête complet d’une note (De, À, Date, Objet)",
      "La profitabilité divisée par deux, désormais sous le secteur",
      "L’indépendance financière se dégrade : le ratio passe au-dessus de 1, les dettes financières dépassent désormais les capitaux propres",
      "Le délai clients s’allonge de 14 jours, au-dessus du secteur : BFR plus élevé, trésorerie sous tension",
      "Une recommandation argumentée : reporter l’emprunt, d’abord relancer les clients et restaurer la rentabilité (ou un autre financement)"
    ],
    corrige: "NOTE\nDe : l’assistant(e) de gestion\nÀ : M. Ponthieu, gérant\nDate : …\nObjet : situation financière et projet d’emprunt\n\nVous m’avez demandé mon avis sur l’emprunt de 80 000 € envisagé pour l’entrepôt.\n\nLa rentabilité s’est fortement dégradée : le taux de profitabilité est passé de 4,2 % à 2,1 %, sous la moyenne du secteur (3,5 %). L’entreprise est aussi devenue dépendante de ses prêteurs : le ratio d’indépendance financière (dettes financières / capitaux propres) est passé de 0,64 à 1,08 ; ses dettes financières dépassent désormais ses capitaux propres. Enfin, les clients paient en 52 jours au lieu de 38, alors que le secteur est à 40 jours : ce retard augmente le besoin en fonds de roulement et pèse sur la trésorerie.\n\nJe vous conseille de reporter ce nouvel emprunt : il ferait encore monter ce ratio et les banques risquent de le refuser ou de le faire payer cher. Il serait préférable d’abord de relancer systématiquement les clients pour revenir vers 40 jours, ce qui libérerait de la trésorerie, et de rechercher les causes de la baisse de rentabilité. Une fois la situation redressée, l’agrandissement pourrait être financé en partie par autofinancement."
  },

  /* ---------------- Système d’information ---------------- */
  {
    id: "cas-morel-processus", type: "processus", chap: "sfd-processus",
    titre: "Menuiserie Morel : du devis à l’encaissement",
    entreprise: "SARL Menuiserie Morel (8 salariés)",
    consigne: "Analysez le processus « du devis à l’encaissement » de la menuiserie, puis proposez des améliorations.",
    annexe: [
      ["Témoignage de Sophie, secrétaire", "« Le client appelle et je note sa demande sur mon carnet. M. Morel va voir le chantier, puis écrit le devis à la main le soir. Je le tape sous traitement de texte et je l’envoie par courrier, parfois une semaine plus tard. À la fin du chantier, je saisis la facture dans un tableur. Je range les factures payées et non payées dans le même classeur, et personne n’a le temps de relancer. Quand je suis absente, personne ne retrouve les devis. »"],
      ["Constat du gérant", "« Des clients signent chez la concurrence avant d’avoir reçu notre devis, et 18 000 € de factures sont impayées depuis plus de 60 jours. »"]
    ],
    attendus: [
      "Les étapes dans l’ordre avec leurs acteurs : client → secrétaire (prise de demande) → gérant (visite, devis manuscrit) → secrétaire (saisie, envoi) → chantier → secrétaire (facture) → classement",
      "Dysfonctionnement : demandes notées sur un carnet personnel (perte d’information, dépendance à Sophie)",
      "Dysfonctionnement : devis écrit à la main puis ressaisi (perte de temps, erreurs) et envoyé une semaine plus tard (clients perdus)",
      "Dysfonctionnement : aucune distinction entre factures payées et impayées, aucune relance (18 000 € d’impayés, trésorerie dégradée)",
      "Solutions : logiciel de devis-factures en ligne utilisable sur chantier (devis envoyé le jour même, transformé en facture sans ressaisie), relances automatiques et suivi des encaissements, documents partagés (GED)"
    ],
    corrige: "Le processus compte six étapes : le client appelle ; Sophie note la demande sur son carnet ; M. Morel visite le chantier et rédige le devis à la main ; Sophie le ressaisit et l’envoie par courrier ; à la fin du chantier, elle saisit la facture dans un tableur ; la facture est classée. Trois dysfonctionnements principaux : (1) l’information dépend d’une seule personne (carnet de Sophie, devis introuvables en son absence) ; (2) le devis est ressaisi et envoyé jusqu’à une semaine après la visite, si bien que des clients signent ailleurs ; (3) les factures payées et impayées sont mélangées et personne ne relance : 18 000 € sont impayés depuis plus de 60 jours. Améliorations : un logiciel de gestion de devis et factures en ligne, utilisable sur tablette pendant la visite (devis envoyé le jour même, puis transformé en facture sans ressaisie) ; des relances automatiques et un tableau de suivi des encaissements ; le stockage partagé des documents (GED) pour que chacun les retrouve."
  },
  {
    id: "cas-morel-logiciel", type: "processus", chap: "sfd-logiciel",
    titre: "Menuiserie Morel : choisir le logiciel",
    entreprise: "SARL Menuiserie Morel, 3 utilisateurs",
    consigne: "Présentez une grille de comparaison des trois logiciels, calculez le coût de la 1re année de chacun et recommandez un logiciel au gérant.",
    annexe: [
      ["Besoins de l’entreprise", "devis et factures · relances automatiques · accès sur chantier par téléphone · notifications SMS aux clients · 3 utilisateurs"],
      ["BatiGest", "39 € HT par mois et par utilisateur · devis, factures, relances automatiques · pas d’application mobile"],
      ["ChantierPro en ligne", "52 € HT par mois et par utilisateur · devis, factures, relances, notifications SMS, GED, application mobile · mise en service 300 € HT"],
      ["Devisio", "25 € HT par mois et par utilisateur · devis seulement"]
    ],
    attendus: [
      "Une grille : les besoins en lignes, les trois logiciels en colonnes, oui/non d’après l’annexe",
      "Coût 1re année : BatiGest 1 404 € HT ; ChantierPro 2 172 € HT ; Devisio 900 € HT",
      "BatiGest éliminé (pas de mobile ni de SMS), Devisio éliminé (devis seulement)",
      "Recommandation : ChantierPro, seul à couvrir tous les besoins ; son surcoût est justifié"
    ],
    corrige: "Grille : seul ChantierPro coche les cinq besoins (devis-factures, relances, mobile, SMS, 3 utilisateurs) ; BatiGest n’a ni application mobile ni SMS ; Devisio ne fait que les devis. Coût de la 1re année : BatiGest 39 × 12 × 3 = 1 404 € HT ; ChantierPro 52 × 12 × 3 + 300 = 2 172 € HT ; Devisio 25 × 12 × 3 = 900 € HT. Je recommande ChantierPro : c’est le seul qui répond à tous les besoins, notamment l’accès sur chantier pour envoyer le devis le jour même et les SMS aux clients. Son surcoût d’environ 770 € par rapport à BatiGest est faible face aux 18 000 € d’impayés que les relances aideront à récupérer."
  },

  /* ---------------- CEJM ---------------- */
  {
    id: "cas-vitalys-livraison", type: "cejm", chap: "cejm-contrat",
    titre: "SARL Vitalys : les chaises jamais livrées",
    entreprise: "SARL Vitalys, restaurant",
    consigne: "Le gérant veut annuler la commande et se faire rembourser la location des chaises. Rédigez le raisonnement juridique.",
    annexe: [
      ["Les faits", "La SARL Vitalys a commandé 200 chaises à un fabricant, livrables le 1er mars pour l’ouverture de son restaurant. Le 20 mars, rien n’est livré malgré deux lettres demandant la livraison. Le restaurant a dû louer des chaises pour 1 800 €."],
      ["D’après l’article 1217 du Code civil", "La partie envers laquelle l’engagement n’a pas été exécuté peut notamment provoquer la résolution du contrat et demander réparation des conséquences de l’inexécution."]
    ],
    attendus: [
      "Faits qualifiés : un acheteur professionnel, un vendeur qui n’a pas livré à la date prévue au contrat, un préjudice de 1 800 €",
      "Problème : l’acheteur peut-il obtenir la résolution du contrat et la réparation de son préjudice quand le vendeur ne livre pas ?",
      "Règles : force obligatoire du contrat (art. 1103) ; sanctions de l’inexécution (art. 1217), cumulables ; mise en demeure préalable ; dommages et intérêts si inexécution, préjudice et lien de causalité",
      "Application : livraison non faite malgré deux lettres (mise en demeure) ; préjudice de 1 800 € causé directement par le défaut de livraison ; aucune force majeure",
      "Conclusion : la SARL Vitalys peut résoudre le contrat et obtenir 1 800 € de dommages et intérêts"
    ],
    // la mission CEJM pas à pas (28 déc. 2026) : pour chaque temps, la bonne formulation en premier (affichées mélangées),
    // pourquoi les deux autres sont des pièges, puis le début de sa phrase
    guide: [{"id": "faits", "titre": "Qualifier les faits", "duree": "environ 4 min", "explication": "On résume le cas avec des mots juridiques : chaque personne devient son rôle (acheteur, vendeur, salarié…), et on ne garde que les faits utiles.", "question": "Laquelle de ces phrases qualifie les faits ?", "choix": ["Un acheteur professionnel n’a pas été livré par son vendeur à la date prévue au contrat, malgré deux lettres de relance, et a dû louer du matériel pour 1 800 €.", "La SARL Vitalys a commandé 200 chaises livrables le 1er mars et, le 20 mars, rien n’est arrivé.", "La partie envers laquelle l’engagement n’a pas été exécuté peut provoquer la résolution du contrat."], "pourquoi": "Qualifier, c’est remplacer les noms par les rôles : la SARL Vitalys, qui a commandé, est l’acheteur ; le fabricant est le vendeur. La phrase avec les noms et les dates recopie le cas, et celle qui commence par « La partie envers laquelle… » est l’article de loi : il vient plus tard, à la règle.", "debut": "Un acheteur professionnel ", "aide": "Qui est qui (acheteur, vendeur), ce qui n’a pas été fait, et le préjudice. Pas de noms propres.", "min": 8}, {"id": "probleme", "titre": "Poser le problème juridique", "duree": "environ 3 min", "explication": "C’est la question de droit que le juge doit trancher : une question générale, qui vaudrait pour n’importe qui, donc sans les noms du cas.", "question": "Lequel est bien posé ?", "choix": ["Un acheteur peut-il obtenir la résolution du contrat et la réparation de son préjudice lorsque le vendeur ne livre pas ?", "La SARL Vitalys peut-elle annuler sa commande de chaises et se faire rembourser 1 800 € ?", "La partie envers laquelle l’engagement n’a pas été exécuté peut-elle provoquer la résolution du contrat ?"], "pourquoi": "La bonne question est générale : « un acheteur », « le vendeur », pas la SARL Vitalys ni les 1 800 €. Et ce n’est pas l’article de loi tourné en question : l’article, c’est la règle, à l’étape suivante.", "debut": "Un acheteur peut-il ", "aide": "Une question générale, sans noms propres, qui finit par un point d’interrogation.", "min": 6, "questionFinale": true}, {"id": "regle", "titre": "Énoncer la règle", "duree": "environ 4 min", "explication": "La règle de droit répond au problème pour tout le monde : sa source (l’article de loi, donné en annexe) et ses conditions.", "question": "Quelle règle répond au problème ?", "choix": ["Article 1217 du Code civil : si un contrat n’est pas exécuté, l’autre partie peut obtenir la résolution du contrat et des dommages et intérêts, en principe après une mise en demeure.", "Un salarié licencié pour faute grave n’a droit ni au préavis ni à l’indemnité de licenciement.", "La SARL Vitalys a le droit d’annuler sa commande et d’être remboursée."], "pourquoi": "La règle est générale et dit d’où elle vient (l’article 1217). La faute grave, c’est du droit du travail : un autre sujet. Et « la SARL Vitalys a le droit… », c’est déjà la conclusion appliquée au cas.", "debut": "D’après l’article 1217 du Code civil, ", "aide": "Ce que la règle permet, et à quelles conditions : un contrat pas exécuté, une mise en demeure, un préjudice.", "min": 10}, {"id": "application", "titre": "Appliquer la règle au cas", "duree": "environ 6 min", "explication": "Ici, les faits précis reviennent : pour chaque condition de la règle, tu montres qu’elle est remplie dans le cas, avec les dates, les lettres, le montant.", "question": "Laquelle applique vraiment la règle ?", "choix": ["Le fabricant n’a livré ni le 1er ni le 20 mars : le contrat n’est pas exécuté. Les deux lettres valent mise en demeure. Les 1 800 € de location viennent de ce défaut de livraison : c’est le préjudice.", "En cas d’inexécution, l’autre partie peut demander la résolution du contrat et des dommages et intérêts.", "Le fabricant a eu tort et le restaurant a raison, c’est évident."], "pourquoi": "Appliquer, c’est vérifier chaque condition avec un fait précis du cas. Réciter la règle sans le cas ne prouve rien, et un avis (« c’est évident ») non plus. C’est ici, et pas à la qualification, qu’on cite les dates et les montants.", "debut": "En l’espèce, ", "aide": "Chaque condition de la règle, avec le fait précis du cas qui la remplit.", "min": 15}, {"id": "conclusion", "titre": "Conclure", "duree": "environ 3 min", "explication": "La conclusion répond au problème posé au début, cette fois pour le cas : oui ou non, et ce que la personne obtient.", "question": "Quelle conclusion répond au problème ?", "choix": ["La SARL Vitalys peut obtenir la résolution du contrat et 1 800 € de dommages et intérêts.", "Il faudrait demander l’avis d’un avocat.", "La SARL Vitalys doit attendre que les chaises arrivent."], "pourquoi": "La conclusion répond à la question du début, avec le cas : oui, l’acheteur peut résoudre le contrat et être indemnisé, ici 1 800 €. « Demander l’avis d’un avocat » ne répond pas, et attendre n’est pas obligatoire : l’article 1217 permet la résolution.", "debut": "Donc la SARL Vitalys ", "aide": "Oui ou non, et ce qu’elle obtient, avec le montant.", "min": 6}],
    corrige: "Faits : un acheteur professionnel a commandé du mobilier livrable à une date précise ; le vendeur n’a pas livré, malgré deux demandes écrites, et l’acheteur a dû louer des chaises pour 1 800 €.\nProblème juridique : un acheteur peut-il obtenir la résolution d’un contrat de vente et la réparation de son préjudice lorsque le vendeur n’exécute pas son obligation de livraison ?\nRègles : les contrats légalement formés tiennent lieu de loi à ceux qui les ont faits (art. 1103). En cas d’inexécution, le créancier peut notamment provoquer la résolution du contrat et demander réparation (art. 1217) ; ces sanctions se cumulent. La résolution et les dommages et intérêts supposent en principe une mise en demeure préalable ; la réparation exige une inexécution, un préjudice et un lien de causalité.\nApplication : le vendeur n’a pas livré au 1er mars ni au 20 mars : l’inexécution est établie. Les deux lettres demandant la livraison valent mise en demeure. Le restaurant a subi un préjudice de 1 800 €, directement causé par l’absence de livraison. Aucun événement de force majeure n’est évoqué.\nConclusion : la SARL Vitalys peut résoudre le contrat (et récupérer un éventuel acompte) et obtenir 1 800 € de dommages et intérêts."
  },
  {
    id: "cas-tessier-licenciement", type: "cejm", chap: "cejm-travail",
    titre: "M. Tessier : licencié sans entretien",
    entreprise: "Une PME de 20 salariés",
    consigne: "M. Tessier conteste son licenciement. Rédigez le raisonnement juridique.",
    annexe: [
      ["Les faits", "M. Tessier, employé en CDI depuis 3 ans, arrive régulièrement en retard malgré deux avertissements écrits. Son employeur lui envoie directement une lettre de licenciement, sans l’avoir convoqué à un entretien."],
      ["D’après le Code du travail", "Tout licenciement pour motif personnel est justifié par une cause réelle et sérieuse (art. L1232-1). L’employeur qui envisage de licencier un salarié le convoque, avant toute décision, à un entretien préalable (art. L1232-2). Si la procédure n’est pas respectée mais que le licenciement a une cause réelle et sérieuse, le juge accorde au salarié une indemnité qui ne peut être supérieure à un mois de salaire (art. L1235-2)."]
    ],
    attendus: [
      "Faits qualifiés : un salarié en CDI, sanctionné pour des retards répétés, licencié pour motif personnel sans convocation à un entretien préalable",
      "Problème : un employeur peut-il licencier un salarié pour motif personnel sans le convoquer à un entretien préalable ?",
      "Règles : cause réelle et sérieuse (L1232-1) ; entretien préalable obligatoire (L1232-2) ; sanction de la procédure irrégulière (L1235-2)",
      "Application : retards répétés malgré deux avertissements = cause réelle et sérieuse probable ; mais aucune convocation = procédure irrégulière",
      "Conclusion : licenciement justifié sur le fond mais irrégulier : indemnité d’au plus un mois de salaire"
    ],
    // la mission CEJM pas à pas (28 déc. 2026) : pour chaque temps, la bonne formulation en premier (affichées mélangées),
    // pourquoi les deux autres sont des pièges, puis le début de sa phrase
    guide: [{"id": "faits", "titre": "Qualifier les faits", "duree": "environ 4 min", "explication": "On résume le cas avec des mots juridiques : chaque personne devient son rôle (salarié, employeur…), et on ne garde que les faits utiles.", "question": "Laquelle de ces phrases qualifie les faits ?", "choix": ["Un salarié en CDI, déjà sanctionné par deux avertissements pour des retards répétés, est licencié pour motif personnel sans avoir été convoqué à un entretien préalable.", "M. Tessier arrive souvent en retard depuis trois ans, et son patron l’a renvoyé par lettre.", "L’employeur qui envisage de licencier un salarié le convoque, avant toute décision, à un entretien préalable."], "pourquoi": "On remplace M. Tessier par « un salarié en CDI » et son patron par « l’employeur », et on garde les faits utiles : les retards, les deux avertissements, pas d’entretien. La phrase avec « M. Tessier » recopie le cas ; celle sur la convocation est l’article L1232-2 : c’est la règle.", "debut": "Un salarié en CDI ", "aide": "Qui est qui (salarié, employeur), ce qui s’est passé, et ce qui a manqué. Pas de noms propres.", "min": 8}, {"id": "probleme", "titre": "Poser le problème juridique", "duree": "environ 3 min", "explication": "C’est la question de droit que le juge doit trancher : une question générale, qui vaudrait pour n’importe qui, donc sans les noms du cas.", "question": "Lequel est bien posé ?", "choix": ["Un employeur peut-il licencier un salarié pour motif personnel sans l’avoir convoqué à un entretien préalable ?", "Le patron de M. Tessier avait-il le droit de le renvoyer par une simple lettre ?", "Tout licenciement pour motif personnel est-il justifié par une cause réelle et sérieuse ?"], "pourquoi": "La bonne question est générale (« un employeur », « un salarié ») et porte sur ce qui pose problème dans le cas : licencier sans entretien. Avec « M. Tessier », c’est la question du cas ; et l’article L1232-1 tourné en question, c’est la règle, pas le problème.", "debut": "Un employeur peut-il ", "aide": "Une question générale, sans noms propres, qui finit par un point d’interrogation.", "min": 6, "questionFinale": true}, {"id": "regle", "titre": "Énoncer la règle", "duree": "environ 4 min", "explication": "La règle de droit répond au problème pour tout le monde : sa source (les articles, donnés en annexe) et ses conditions.", "question": "Quelle règle répond au problème ?", "choix": ["Un licenciement pour motif personnel exige une cause réelle et sérieuse (L1232-1) et un entretien préalable (L1232-2) ; sans entretien mais avec une cause réelle et sérieuse, le salarié a droit à une indemnité d’au plus un mois de salaire (L1235-2).", "Si un contrat n’est pas exécuté, l’autre partie peut obtenir sa résolution et des dommages et intérêts (article 1217 du Code civil).", "M. Tessier doit recevoir une indemnité."], "pourquoi": "Trois articles du Code du travail, avec leurs conditions : la cause réelle et sérieuse, l’entretien préalable, et ce qui se passe si l’entretien manque. L’article 1217, c’est le droit des contrats (le cas Vitalys) ; « M. Tessier doit recevoir… », c’est déjà la conclusion.", "debut": "D’après le Code du travail, ", "aide": "Les conditions d’un licenciement pour motif personnel, et ce qui se passe si la procédure n’est pas respectée.", "min": 12}, {"id": "application", "titre": "Appliquer la règle au cas", "duree": "environ 6 min", "explication": "Ici, les faits précis reviennent : pour chaque condition de la règle, tu montres si elle est remplie dans le cas.", "question": "Laquelle applique vraiment la règle ?", "choix": ["M. Tessier arrive souvent en retard malgré deux avertissements écrits : la cause est réelle et sérieuse. Mais son employeur ne l’a jamais convoqué à un entretien : la procédure n’est pas respectée.", "Tout licenciement pour motif personnel doit avoir une cause réelle et sérieuse et être précédé d’un entretien.", "L’employeur a eu raison de le licencier, il était toujours en retard."], "pourquoi": "On vérifie chaque condition avec un fait précis : les retards et les deux avertissements (la cause), l’absence de convocation (la procédure). Réciter les articles ne suffit pas, et « il a eu raison » oublie que l’entretien n’a pas eu lieu.", "debut": "En l’espèce, ", "aide": "Chaque condition de la règle, avec le fait précis du cas : remplie ou pas.", "min": 15}, {"id": "conclusion", "titre": "Conclure", "duree": "environ 3 min", "explication": "La conclusion répond au problème posé au début, cette fois pour le cas : oui ou non, et ce que la personne obtient.", "question": "Quelle conclusion répond au problème ?", "choix": ["Le licenciement de M. Tessier est justifié sur le fond, mais irrégulier : il peut obtenir une indemnité d’au plus un mois de salaire.", "Le licenciement est annulé et M. Tessier retrouve son poste.", "Le licenciement est parfaitement régulier : M. Tessier n’obtient rien."], "pourquoi": "La cause est réelle et sérieuse, donc le licenciement tient ; mais sans entretien, la procédure est irrégulière : l’article L1235-2 lui donne au plus un mois de salaire. Ni réintégration, ni « rien du tout ».", "debut": "Donc le licenciement de M. Tessier ", "aide": "Justifié ou pas, régulier ou pas, et ce qu’il obtient.", "min": 8}],
    corrige: "Faits : un salarié en CDI, déjà sanctionné par deux avertissements pour des retards répétés, est licencié pour motif personnel par une simple lettre, sans convocation à un entretien préalable.\nProblème juridique : un employeur peut-il licencier un salarié pour motif personnel sans l’avoir convoqué à un entretien préalable, et quelles en sont les conséquences ?\nRègles : le licenciement pour motif personnel doit reposer sur une cause réelle et sérieuse (L1232-1). Avant toute décision, l’employeur doit convoquer le salarié à un entretien préalable (L1232-2). Si la procédure n’est pas respectée mais que la cause est réelle et sérieuse, le salarié a droit à une indemnité d’au plus un mois de salaire (L1235-2).\nApplication : les retards répétés, malgré deux avertissements, constituent des faits réels et suffisamment sérieux : le motif semble justifié. En revanche, M. Tessier n’a jamais été convoqué : la procédure n’a pas été respectée.\nConclusion : le licenciement est justifié sur le fond mais irrégulier en la forme ; M. Tessier peut obtenir une indemnité d’au plus un mois de salaire."
  },

  /* ---------------- Anglais ---------------- */
  {
    id: "cas-en-fourday", type: "anglais-cr", chap: "anglais-cr",
    titre: "Four days, same pay: a Bristol firm counts the results",
    source: "The Westbridge Post, by Emma Clarke, 14 October 2026 (article written for the carnet)",
    consigne: "Rendez compte en français de cet article (environ 120 mots).",
    texte: [
      "Six months ago, Harbour Software, a Bristol company with 85 employees, stopped opening its offices on Fridays. Staff now work four days a week for the same salary. The managers were worried: would customers complain? Would work be left unfinished?",
      "The results, published last week, are surprising. Sick leave has fallen by 40 per cent, and only two employees have left the company, compared with eleven the year before. “People come in on Monday with more energy,” says Priya Shah, the head of human resources. Productivity has not dropped: the number of projects delivered on time has even risen slightly.",
      "However, the change was not easy. Meetings were shortened to 25 minutes, and every team had to agree on which tasks could be stopped. Some employees admit that their four days are more intense. “I work faster, but I am more tired on Thursday evening,” explains Tom, a developer.",
      "Experts warn that the model does not suit every sector: a hospital or a shop cannot simply close on Fridays. But for Harbour Software, there is no going back. The company now uses its four-day week to attract new talent in a difficult job market."
    ],
    verifs: [
      { q: "De quoi parle l’article ?", r: "D’une entreprise qui passe à la semaine de quatre jours, sans baisse de salaire", p: ["D’une entreprise qui fait travailler ses salariés le week-end", "D’une entreprise qui ferme définitivement", "Du télétravail le vendredi"] },
      { q: "Que veut dire « sick leave has fallen by 40 per cent » ?", r: "Les arrêts maladie ont baissé de 40 %", p: ["40 % des salariés sont partis", "Les salaires ont baissé de 40 %"] }
    ],
    attendus: [
      "La présentation : article du Westbridge Post, écrit par Emma Clarke, publié le 14 octobre 2026, sur la semaine de quatre jours",
      "Le contexte : Harbour Software, à Bristol, 85 salariés, fermée le vendredi depuis six mois, même salaire",
      "Les résultats : arrêts maladie −40 %, deux départs contre onze l’an dernier, productivité maintenue, plus d’énergie (Priya Shah, DRH)",
      "Les difficultés : réunions de 25 minutes, choix des tâches à abandonner, journées plus intenses et fatigue (Tom, développeur)",
      "Les limites et la conclusion : modèle pas adapté à tous les secteurs (hôpital, magasin) ; l’entreprise le garde et s’en sert pour recruter"
    ],
    corrige: "Cet article du Westbridge Post, écrit par Emma Clarke et publié le 14 octobre 2026, présente l’expérience de la semaine de quatre jours dans une entreprise britannique. Depuis six mois, Harbour Software, à Bristol (85 salariés), ferme ses bureaux le vendredi sans baisser les salaires. Les résultats sont positifs : les arrêts maladie ont baissé de 40 %, seuls deux salariés sont partis contre onze l’année précédente, et la productivité n’a pas diminué. Selon la responsable des ressources humaines, les salariés reviennent plus énergiques. Le changement a pourtant demandé des efforts : réunions limitées à 25 minutes, abandon de certaines tâches, et des journées plus intenses qui fatiguent certains salariés. Les experts rappellent que ce modèle ne convient pas à tous les secteurs, mais l’entreprise le conserve et l’utilise pour attirer de nouveaux talents."
  },
  {
    id: "cas-en-bureau", type: "anglais-cr", chap: "anglais-cr",
    titre: "Back to the office? Companies are paying with perks",
    source: "The Morning Ledger, by James Holloway, 2 October 2026 (article written for the carnet)",
    consigne: "Rendez compte en français de cet article (environ 120 mots).",
    texte: [
      "After years of working from home, many employees in London are being asked to return to the office three days a week. Not everyone is happy. According to a survey of 2,000 workers published in September, 58 per cent would prefer to stay at home most of the time, mainly to avoid long and expensive journeys.",
      "To convince their staff, companies are getting creative. A London bank now offers free breakfasts and a gym in its building. An insurance company has opened a quiet room with sofas and plants, and organises cooking classes at lunchtime. “We want the office to be a place where people want to be, not a place where they have to be,” says its director, Mark Ellis.",
      "But perks are not always enough. Unions point out that the cost of transport has increased by 9 per cent this year, and that free coffee does not pay for a train ticket. Some firms have chosen a different solution: they let each team decide together which days they come in.",
      "For many experts, the future is hybrid. The question is no longer “office or home?” but “what is the office for?”"
    ],
    verifs: [
      { q: "Quel est le thème de l’article ?", r: "Le retour au bureau et les avantages offerts pour convaincre les salariés", p: ["La fermeture des bureaux à Londres", "Les vacances des salariés", "Le prix des petits-déjeuners"] },
      { q: "Que veut dire « perks » ?", r: "Des avantages pour les salariés", p: ["Des parcs", "Des primes de départ"] }
    ],
    attendus: [
      "La présentation : article du Morning Ledger, écrit par James Holloway, publié le 2 octobre 2026, sur le retour au bureau",
      "Le constat : les salariés londoniens doivent revenir trois jours par semaine ; 58 % des 2 000 sondés préfèrent rester chez eux (trajets longs et chers)",
      "Les avantages offerts : petits-déjeuners gratuits, salle de sport, salle calme avec canapés, cours de cuisine ; l’idée de Mark Ellis",
      "Les limites : transports +9 % selon les syndicats, les avantages ne paient pas le trajet ; autre solution : chaque équipe choisit ses jours",
      "La conclusion : l’avenir est hybride, la question devient « à quoi sert le bureau ? »"
    ],
    corrige: "Cet article du Morning Ledger, écrit par James Holloway le 2 octobre 2026, traite du retour au bureau après des années de télétravail. À Londres, de nombreux salariés doivent désormais revenir trois jours par semaine, mais selon un sondage auprès de 2 000 salariés, 58 % préféreraient rester chez eux, surtout pour éviter des trajets longs et coûteux. Pour les convaincre, des entreprises offrent des avantages : petits-déjeuners gratuits et salle de sport dans une banque, salle calme avec canapés et cours de cuisine dans une compagnie d’assurance, dont le directeur veut que le bureau soit un lieu où l’on a envie d’être. Ces avantages ne suffisent pas toujours : les syndicats rappellent que les transports ont augmenté de 9 %. Certaines entreprises laissent donc les équipes choisir leurs jours de présence. Pour les experts, l’avenir est hybride : il faut repenser l’utilité du bureau."
  },
  {
    id: "cas-en-mail-bienetre", type: "anglais-mail", chap: "anglais-mail",
    titre: "Corporate Happiness : les nouvelles mesures de bien-être",
    consigne: "Vous êtes Dylan Robinson, coach chez Corporate Happiness. Écrivez un e-mail (environ 120 mots) au personnel de l’entreprise cliente pour présenter les nouvelles mesures de bien-être.",
    annexe: [
      ["Les mesures à présenter (toutes)", "ordinateurs portables et espace de travail flexible · un cours de cuisine et une séance de sophrologie chaque semaine · une salle de repos avec fauteuils et canapés · boissons gratuites · possibilité de passer à la semaine de 4 jours avant les vacances d’été"]
    ],
    verifs: [
      { q: "Combien de mesures ton e-mail doit-il présenter ?", r: "Les cinq", p: ["Deux ou trois, au choix", "Une seule, bien développée"] }
    ],
    attendus: [
      "Un objet, une formule d’appel (Dear all, / Dear colleagues,)",
      "La raison de l’e-mail (I am writing to tell you about our new well-being measures)",
      "Les cinq mesures, toutes présentes : laptops and flexible workspace, weekly cooking class and sophrology session, break room with armchairs and sofas, free drinks, four-day week before the summer holidays",
      "Le but des mesures (to improve your well-being / work-life balance)",
      "Une formule de fin et une signature (Kind regards, Dylan Robinson, Coach)",
      "Aucun mot français ; verbes corrects"
    ],
    corrige: "Subject: New well-being measures\n\nDear all,\n\nI am writing to tell you about the new measures we are introducing to improve your well-being at work.\n\nFirst, every employee will receive a laptop, and you will be able to work in a flexible workspace. Every week, we will offer a cooking class and a sophrology session. We have also opened a break room with armchairs and sofas, where drinks are free. Finally, before the summer holidays, you will be able to work a four-day week.\n\nWe hope these changes will help you feel better and find a good work-life balance. If you have any questions, please do not hesitate to contact me.\n\nKind regards,\n\nDylan Robinson\nCoach, Corporate Happiness"
  },
  {
    id: "cas-en-mail-gite", type: "anglais-mail", chap: "anglais-mail",
    titre: "Gîte Les Hirondelles : répondre à un client anglais",
    consigne: "Vous êtes l’assistant(e) du gîte Les Hirondelles. M. Thompson, un touriste britannique, demande s’il peut réserver 3 nuits en juillet. Répondez-lui en anglais (environ 100 mots).",
    annexe: [
      ["Les informations à donner (toutes)", "c’est disponible du 14 au 17 juillet · 95 € la nuit, petit-déjeuner compris · pour réserver : un acompte de 30 % · parking gratuit · les animaux ne sont pas acceptés · remercier M. Thompson de sa demande"]
    ],
    verifs: [
      { q: "Quels éléments ta réponse doit-elle contenir ?", r: "Les six informations de la consigne", p: ["Seulement le prix", "Le prix et les dates seulement"] }
    ],
    attendus: [
      "Dear Mr Thompson, et un remerciement pour sa demande",
      "Les dates disponibles (from 14 to 17 July)",
      "Le prix (95 euros per night, breakfast included)",
      "La réservation (a deposit of 30 %)",
      "Le parking gratuit et le refus des animaux (pets are not allowed)",
      "Une formule de fin (Kind regards,) et une signature ; aucun mot français"
    ],
    corrige: "Subject: Your booking request\n\nDear Mr Thompson,\n\nThank you for your email and for your interest in Les Hirondelles.\n\nI am pleased to tell you that the cottage is available from 14 to 17 July. The price is 95 euros per night, breakfast included. To book, please pay a deposit of 30 %. Free parking is available, but I am sorry to inform you that pets are not allowed.\n\nIf you have any questions, please do not hesitate to contact me.\n\nKind regards,\n\nLéa Martin\nAssistant, Gîte Les Hirondelles"
  }
];
const TEXTES_PHILO = [];
const DOCS = Object.fromEntries(DOCUMENTS.map((d) => [d.id, d]));
// les articles d’anglais servent aussi de sujets dans « Exercice type BTS »
for (const d of DOCUMENTS) if (d.type === "anglais-cr") {
  const ch = CHAPITRES.find((c) => c.id === d.chap);
  if (ch) ch.sujets.push({ type: "cr", texte: `${d.titre}\n\n${d.texte.join("\n\n")}\n\n(${d.source})\n\nConsigne : ${d.consigne}` });
}

/* À quoi sert chaque indicateur des missions de calcul (lecture guidée, 23 déc. 2026) : la question à laquelle il répond,
   en mots simples. Le verdict et la conséquence propres à chaque cas sont dans son champ « lire ». */
const SERT_INDICATEUR = {
  "frng": "Il répond à une question : l’argent durable de l’entreprise (l’argent des associés et les emprunts longs) suffit-il à payer ce qu’elle garde longtemps (locaux, machines, véhicules) ? S’il en reste, ce surplus sert à faire tourner l’activité ; s’il en manque, ces biens sont payés avec de l’argent à court terme.",
  "bfr": "Il dit combien d’argent l’activité de tous les jours bloque : le stock pas encore vendu et les clients qui n’ont pas encore payé, moins les fournisseurs pas encore payés. Positif, c’est un besoin à financer ; négatif, l’activité apporte de l’argent.",
  "tn": "C’est ce qui reste vraiment sur le compte en banque : trésorerie nette = FRNG − BFR. Elle dit si l’entreprise a de l’argent d’avance ou si elle vit à découvert.",
  "mc": "Elle dit ce que l’entreprise gagne sur ce qu’elle achète pour revendre : les ventes de marchandises moins ce que ces marchandises lui ont coûté.",
  "va": "Elle mesure la richesse que l’entreprise crée elle-même : ce qu’elle vend et produit, moins ce qu’elle achète aux autres entreprises (matières, loyer, électricité…).",
  "ebe": "C’est ce que rapporte le métier lui-même, une fois payés les salariés et les impôts et taxes, avant l’usure du matériel, les intérêts et l’impôt sur les bénéfices. Il dit si l’activité est rentable en elle-même.",
  "re": "C’est l’EBE moins l’usure du matériel (les amortissements) : ce que rapporte l’activité normale de l’entreprise, matériel compris.",
  "res": "C’est le bénéfice (ou la perte) de l’année, une fois tout payé : les charges, les intérêts des emprunts et l’impôt. Il dit si l’entreprise a gagné ou perdu de l’argent.",
  "caf": "C’est l’argent que l’activité a vraiment rapporté dans l’année et que l’entreprise peut garder : de quoi rembourser ses emprunts ou acheter du matériel sans demander d’argent à la banque.",
  "indep": "Il compare ce que l’entreprise doit aux banques (ses dettes financières) à l’argent de ses propriétaires (ses capitaux propres). En dessous de 1, elle doit moins aux banques que ce que ses propriétaires ont mis : elle reste indépendante.",
  "profit": "Il dit combien l’entreprise garde de bénéfice sur 100 € de ventes.",
  "delai": "Il dit en combien de jours, en moyenne, les clients paient l’entreprise. Plus c’est long, plus l’argent reste bloqué chez les clients, et plus le BFR grossit."
};
