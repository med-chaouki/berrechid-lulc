const words = {
  en: {
    independent: 'Independent project · Non-official',
    title: 'Berrechid Land Cover 2025',
    mapView: 'Map view', opacity: 'Layer opacity', limitations: 'Study limitations',
    caption: 'Sentinel-1 + Sentinel-2 · 10 m analysis, 30 m display',
    periods: ['March–April', 'May–June', 'July–September'],
    classes: ['Water', 'Vegetation', 'Built-up', 'Bare soil'],
    change: 'Change', areas: 'Class areas', accuracy: 'Accuracy on manual polygons',
    overall: 'Overall', producer: "Producer’s", user: "User’s", class: 'Class',
    sample: 'Accuracy is measured on a small set of manual polygons.',
    changed: 'Changed area', changeNote: 'Colour shows the new class of changed pixels.',
    gains: 'Gains', losses: 'Losses', transitions: 'Transitions', fromTo: 'From / to',
    areaNote: 'Areas are pixel counts without classification-error adjustment.',
    noData: 'Map data are unavailable. Build docs/data using scripts/prepare_web_data.py.',
    limits: [
      'A check of 150 random points suggests about 86 km² of real built-up (approximate). Only about 16% (P1) and 35% (P2, P3) of pixels mapped as built-up are really built. Built-up areas and changes are strongly overestimated.',
      'P1 misses about two thirds of reference bare-soil pixels, mostly mapped as vegetation or built-up.',
      'Pixels within a polygon are similar, so accuracy is probably optimistic. Water has only 60 test pixels.',
      'The NDVI thresholds and P1 reference correction were decided after initial test results. The test set is not fully independent of the method.',
      'Only P1 bare-soil polygons were reviewed individually. Other polygons are assumed valid for all periods.',
      'The P1 test set differs from P2 and P3, so scores are not directly comparable.',
      'Areas are pixel counts, without error adjustment. Changes combine seasonal dynamics and classification errors from both dates, especially for P1 bare soil.'
    ]
  },
  fr: {
    independent: 'Projet indépendant · Non officiel',
    title: 'Occupation du sol à Berrechid 2025',
    mapView: 'Vue cartographique', opacity: 'Opacité de la couche', limitations: 'Limites de l’étude',
    caption: 'Sentinel-1 + Sentinel-2 · Analyse à 10 m, affichage à 30 m',
    periods: ['Mars–avril', 'Mai–juin', 'Juillet–septembre'],
    classes: ['Eau', 'Végétation', 'Bâti', 'Sol nu'],
    change: 'Changement', areas: 'Superficies par classe', accuracy: 'Exactitude sur les polygones manuels',
    overall: 'Globale', producer: 'Producteur', user: 'Utilisateur', class: 'Classe',
    sample: 'L’exactitude est mesurée sur un petit ensemble de polygones manuels.',
    changed: 'Surface changée', changeNote: 'La couleur indique la nouvelle classe des pixels modifiés.',
    gains: 'Gains', losses: 'Pertes', transitions: 'Transitions', fromTo: 'De / vers',
    areaNote: 'Les superficies sont des comptages de pixels sans correction des erreurs de classification.',
    noData: 'Données cartographiques indisponibles. Exécutez scripts/prepare_web_data.py.',
    limits: [
      'Un contrôle de 150 points aléatoires suggère environ 86 km² de bâti réel (estimation approximative). Seuls environ 16 % (P1) et 35 % (P2, P3) des pixels cartographiés comme bâtis le sont réellement. Les superficies bâties et leurs changements sont fortement surestimés.',
      'En P1, environ deux tiers des pixels de référence du sol nu sont manqués, surtout classés en végétation ou en bâti.',
      'Les pixels d’un même polygone se ressemblent, ce qui rend l’exactitude probablement optimiste. L’eau compte seulement 60 pixels de test.',
      'Les seuils NDVI et la correction de référence P1 ont été décidés après les premiers résultats. Le test n’est pas entièrement indépendant de la méthode.',
      'Seuls les polygones de sol nu de P1 ont été examinés individuellement. Les autres sont supposés valides pour toutes les périodes.',
      'Le jeu de test P1 diffère de ceux de P2 et P3. Les scores ne sont donc pas directement comparables.',
      'Les superficies sont des comptages de pixels sans correction. Les changements combinent dynamique saisonnière et erreurs des deux dates, surtout pour le sol nu en P1.'
    ]
  }
};
