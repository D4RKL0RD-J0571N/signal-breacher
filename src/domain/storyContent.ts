// Pure TypeScript Narrative & Micro-Dialogue Registry (EN / ES / FR / DE, 0 DOM / 0 React imports)
import type { AssetSlotId } from '../assets/assetPackRegistry';
import type { LocaleId } from '../i18n/types';

export type StorySpeakerId =
  | 'relay_ai'
  | 'op_conductor'
  | 'op_salvager'
  | 'op_overclocker'
  | 'op_architect'
  | 'elite_aegis'
  | 'elite_vortex'
  | 'boss_nullifier';

export interface StoryDialogueLine {
  speakerId: StorySpeakerId;
  callsign: string;
  portraitSlot: AssetSlotId;
  accentHex: string;
  text: string;
}

export type StoryBeatTrigger =
  | 'sector_1'
  | 'sector_2'
  | 'sector_3'
  | 'sector_4'
  | 'sector_5'
  | 'sector_6';

export interface StoryBeatState {
  beatId: StoryBeatTrigger;
  title: string;
  lines: StoryDialogueLine[];
  lineIndex: number;
}

export interface CommsSnippet {
  speakerId: StorySpeakerId;
  callsign: string;
  portraitSlot: AssetSlotId;
  accentHex: string;
  text: string;
}

interface SpeakerMeta {
  speakerId: StorySpeakerId;
  callsign: string;
  portraitSlot: AssetSlotId;
  accentHex: string;
}

interface StoryLocalePack {
  sectorTitles: Record<1 | 2 | 3 | 4 | 5 | 6, string>;
  sectorIntros: Record<1 | 2 | 3 | 4 | 5 | 6, string>;
  bossAlert: string;
  operatorReplies: Record<string, Record<1 | 2 | 3 | 4 | 5 | 6, string>>;
  levelQuips: Record<string, readonly string[]>;
  levelCoreCritical: string;
  levelBossActive: string;
  levelFusionReady: string;
  debriefVictory: string;
  debriefExtraction: (stage: number) => string;
  debriefDefeat: (stage: number) => string;
}

const RELAY_SPEAKER: SpeakerMeta = {
  speakerId: 'relay_ai',
  callsign: 'AEGIS-9 // CORE AI',
  portraitSlot: 'relay_ai_portrait',
  accentHex: '#22D3EE',
};

const ENEMY_SPEAKERS: Record<'elite_aegis' | 'elite_vortex' | 'boss_nullifier', SpeakerMeta> = {
  elite_aegis: {
    speakerId: 'elite_aegis',
    callsign: 'AEGIS WARDEN // VANGUARD',
    portraitSlot: 'elite_aegis',
    accentHex: '#818CF8',
  },
  elite_vortex: {
    speakerId: 'elite_vortex',
    callsign: 'VORTEX WARDEN // GRAVITY WING',
    portraitSlot: 'elite_vortex',
    accentHex: '#C084FC',
  },
  boss_nullifier: {
    speakerId: 'boss_nullifier',
    callsign: 'NULLIFIER SOVEREIGN',
    portraitSlot: 'boss_nullifier',
    accentHex: '#F43F5E',
  },
};

const OPERATOR_SPEAKERS: Record<string, SpeakerMeta> = {
  op_conductor: { speakerId: 'op_conductor', callsign: 'VEX // CONDUCTOR', portraitSlot: 'op_conductor', accentHex: '#22D3EE' },
  op_salvager: { speakerId: 'op_salvager', callsign: 'KARA // SALVAGER', portraitSlot: 'op_salvager', accentHex: '#F59E0B' },
  op_overclocker: { speakerId: 'op_overclocker', callsign: 'ZERO // OVERCLOCKER', portraitSlot: 'op_overclocker', accentHex: '#F43F5E' },
  op_architect: { speakerId: 'op_architect', callsign: 'BASTION // ARCHITECT', portraitSlot: 'op_architect', accentHex: '#10B981' },
};

const STORY_PACKS: Record<LocaleId, StoryLocalePack> = {
  en: {
    sectorTitles: {
      1: 'SECTOR 01 // PERIMETER BREACH',
      2: 'SECTOR 02 // ARMORED ESCALATION',
      3: 'SECTOR 03 // AEGIS WARDEN & EXTRACTION',
      4: 'SECTOR 04 // VOID PLASMA SURGE',
      5: 'SECTOR 05 // VORTEX INCURSION',
      6: 'SECTOR 06 // NULLIFIER SOVEREIGN',
    },
    sectorIntros: {
      1: 'Frontier Relay AEGIS-9 under Nullifier Swarm probe. Keep the Quantum Core online and sweep dropped telemetry.',
      2: 'Armored Hex phalanxes detected in outer orbit. Watch their formation wings before they break into dive lanes.',
      3: 'Elite Aegis Warden warping in with escort shielders. Defeat it to unlock an emergency Shard Extraction window.',
      4: 'Corruptor Spires are launching slow Void Plasma Bolts at the Core. Sweep pulses or drones across incoming bolts to intercept!',
      5: 'Vortex Warden is compressing the orbital perimeter. Hold your lane discipline—the Sovereign flagship is right behind it.',
      6: 'Your frontier relay beacon ends tonight, Commander. Surrender the black-box Core to the Nullifier Armada.',
    },
    bossAlert: 'ALERT: Sovereign-class dreadnought signature on final approach. All defense uplinks to battle stations!',
    operatorReplies: {
      op_conductor: {
        1: 'Arc grid calibrated. Let their scouts cluster in formation—my lightning loves a crowd.',
        2: 'Thick plating only conducts voltage better once I chain across their wingmen.',
        3: 'An Aegis shield-bearer? I will short its emitters and bank the telemetry myself.',
        4: 'Void bolts incoming—one Shock arc will strip both their tether and their escort screen.',
        5: 'Gravity wells pull packs tighter together. That just saves my relay the travel time.',
        6: 'Try taking it, Sovereign. AEGIS-9 is wired directly to my grid—light it up!',
      },
      op_salvager: {
        1: 'Relay Core stabilized. Keep those Harvesters off our shards—every fragment fuels a Fusion.',
        2: 'Heavy hulls carry rich alloy. Break their wedge and we synthesize early.',
        3: 'Extraction beacon noted, AEGIS-9. Let us see if we can crack the Warden first.',
        4: 'Targeting uplink set to point-defense. Knock those plasma bolts down before they scratch the hull.',
        5: 'Hold together, Core. One more clean fusion and we can weather anything in this orbit.',
        6: 'You want our archives, Sovereign? Come collect the scrap our weapons leave behind.',
      },
      op_overclocker: {
        1: 'Reactor safeties off. Let the swarm sweep in—I have an Overclock waiting for them.',
        2: 'Slow armored formations make easy targets when the thermal pulse drops.',
        3: 'No retreat at Sector 3. Cut straight through the Warden and push deeper.',
        4: 'If those plasma bolts get close to AEGIS-9, I will detonate Overclock right in their path.',
        5: 'Core vents running hot—just how I like it before a flagship duel.',
        6: 'Save the speech, Sovereign. Watch how fast an overcharged Core burns through your hull.',
      },
      op_architect: {
        1: 'Escort drones deployed on orbital patrol. Mines armed—AEGIS-9 will not fall on my watch.',
        2: 'Let the Bastions march into the minefield. Our perimeter ring holds.',
        3: 'Citadel protocols online. Drones will screen the Core while I dismantle the Warden.',
        4: 'Automated drones double as point-defense interceptors. No Void Bolt touches the reactor.',
        5: 'Tightening defensive orbits around the Core. Hold the inner ring!',
        6: 'AEGIS-9 is a fortress, Sovereign. Break yourself against our walls.',
      },
    },
    levelQuips: {
      op_conductor: [
        'Voltage harmonics climbing—pick a module that chains across squads.',
        'Grid efficiency up. Watch for Shock synergies to interrupt Void tethers.',
        'Targeting uplink synced. Ready to overload the next formation.',
      ],
      op_salvager: [
        'Telemetry decoded! Pick carefully—every slot brings a Fusion closer.',
        'Clean salvage. Keep passives and evolutions balanced for the deep sectors.',
        'Reactor holding steady. Let us upgrade the uplink and stay sharp.',
      ],
      op_overclocker: [
        'More output, less hesitation. Let us crank the burst ceiling higher.',
        'Heat levels rising—grab something that punishes diving packs.',
        'Good kill tempo. One more upgrade and we shred their escorts.',
      ],
      op_architect: [
        'Defense matrix expanded. Reinforce the Core perimeter.',
        'New schematic compiled—layer drones, mines, and area control.',
        'Fortification upgraded. AEGIS-9 holds firm.',
      ],
    },
    levelCoreCritical: 'WARNING: Quantum Core below 35% integrity—prioritize Core defense or emergency repair!',
    levelBossActive: 'Sovereign shields cycle fast—punish its Exposed phase and clear incoming Void Bolts!',
    levelFusionReady: 'Synthesis threshold met: two leveled weapons are ready to merge in the Fusion Lab.',
    debriefVictory: 'Nullifier Sovereign neutralized. Relay Station AEGIS-9 signal corridor is clear!',
    debriefExtraction: (s) => `Emergency Extraction complete from Sector 0${s}. Recovered shards secured for Research.`,
    debriefDefeat: (s) => `AEGIS-9 Core overloaded in Sector 0${s}. Uploading black-box Research telemetry for the next defense cycle.`,
  },
  es: {
    sectorTitles: {
      1: 'SECTOR 01 // BRECHA PERIMETRAL',
      2: 'SECTOR 02 // ESCALADA BLINDADA',
      3: 'SECTOR 03 // GUARDIÁN AEGIS Y EXTRACCIÓN',
      4: 'SECTOR 04 // OLEADA DE PLASMA DEL VACÍO',
      5: 'SECTOR 05 // INCURSIÓN VÓRTICE',
      6: 'SECTOR 06 // SOBERANO ANULADOR',
    },
    sectorIntros: {
      1: 'Estación AEGIS-9 bajo sondeo del Enjambre Anulador. Protege el Núcleo Cuántico y recoge la telemetría caída.',
      2: 'Falanges Hex blindadas detectadas en órbita exterior. Observa sus alas antes de que lancen picados.',
      3: 'Guardián Aegis de élite entrando con escoltas. Derrótalo para abrir la ventana de Extracción de emergencia.',
      4: 'Las Agujas Corruptoras disparan Rayos de Plasma lentos al Núcleo. ¡Intercéptalos con pulsos o drones!',
      5: 'El Guardián Vórtice comprime el perímetro orbital. Mantén la línea: el acorazado Soberano viene detrás.',
      6: 'Tu baliza fronteriza cae esta noche, Comandante. Entrega el Núcleo a la Armada Anuladora.',
    },
    bossAlert: 'ALERTA: Acorazado clase Soberano en aproximación final. ¡Todos los enlaces a puestos de combate!',
    operatorReplies: {
      op_conductor: {
        1: 'Red de arcos calibrada. Deja que formen escuadrón: mis rayos adoran las multitudes.',
        2: 'Su blindaje solo conduce mejor el voltaje cuando encadeno entre sus escoltas.',
        3: '¿Un portador de escudo Aegis? Cortocircuitaré sus emisores personalmente.',
        4: 'Rayos del Vacío en camino: un arco Shock cortará sus enlaces y su pantalla.',
        5: 'Los pozos gravitatorios agrupan al enjambre. Eso ahorra distancia a mi relé.',
        6: 'Inténtalo, Soberano. AEGIS-9 está conectado a mi red: ¡descarga total!',
      },
      op_salvager: {
        1: 'Núcleo estabilizado. Aleja a los Recolectores: cada fragmento acerca una Fusión.',
        2: 'Los cascos pesados rinden buena aleación. Rompe su cuña y sintetizamos pronto.',
        3: 'Baliza de extracción registrada, AEGIS-9. Veamos si caemos al Guardián primero.',
        4: 'Enlace en defensa puntual. Derriba esos proyectiles antes de que rocen el casco.',
        5: 'Resiste, Núcleo. Una fusión limpia más y aguantaremos toda la órbita.',
        6: '¿Quieres nuestros archivos, Soberano? Ven a recoger la chatarra de nuestras armas.',
      },
      op_overclocker: {
        1: 'Seguros fuera. Que entren en formación: tengo un Overclock listo para ellos.',
        2: 'Las cuñas lentas son blancos fáciles cuando cae el pulso térmico.',
        3: 'Sin retirada en el Sector 3. Atraviesa al Guardián y sigue adelante.',
        4: 'Si esos rayos se acercan a AEGIS-9, detonaré Overclock justo en su trayectoria.',
        5: 'Conductos al rojo vivo: justo como prefiero antes de enfrentar al buque insignia.',
        6: 'Ahórrate el discurso, Soberano. Mira qué rápido arde tu casco.',
      },
      op_architect: {
        1: 'Drones escolta en patrulla y minas armadas. AEGIS-9 no caerá bajo mi mando.',
        2: 'Que los Bastiones marchen directo al campo minado. El anillo resiste.',
        3: 'Protocolos de ciudadela activos. Los drones cubrirán el Núcleo mientras cae el Guardián.',
        4: 'Nuestros drones interceptan proyectiles automáticamente. Ningún rayo tocará el reactor.',
        5: 'Cerrando órbitas defensivas alrededor del Núcleo. ¡Mantén el anillo interior!',
        6: 'AEGIS-9 es una fortaleza, Soberano. Estréllate contra nuestros muros.',
      },
    },
    levelQuips: {
      op_conductor: [
        'Armónicos en alza: elige un módulo que encadene entre escuadrones.',
        'Eficiencia eléctrica al máximo. Usa Shock para cortar enlaces.',
        'Enlace sincronizado. Listo para sobrecargar la siguiente oleada.',
      ],
      op_salvager: [
        '¡Telemetría descifrada! Cada ranura nos acerca a una Fusión.',
        'Buena recuperación. Equilibra pasivas y evoluciones para sectores profundos.',
        'Reactor estable. Mejoremos el enlace con cabeza.',
      ],
      op_overclocker: [
        'Más potencia, cero dudas. Elevemos el techo de daño.',
        'Temperatura subiendo: toma algo para castigar los picados.',
        'Buen ritmo. Una mejora más y trituramos sus escoltas.',
      ],
      op_architect: [
        'Matriz defensiva ampliada. Refuerza el perímetro del Núcleo.',
        'Nuevo plano compilado: combina drones, minas y control de zona.',
        'Fortificación mejorada. AEGIS-9 se mantiene firme.',
      ],
    },
    levelCoreCritical: 'AVISO: Núcleo por debajo del 35% de integridad. ¡Prioriza defensa o reparación!',
    levelBossActive: 'Los escudos del Soberano rotan rápido: ¡castiga su fase Expuesta y limpia los Rayos!',
    levelFusionReady: 'Umbral de síntesis listo: dos armas mejoradas pueden unirse en el Lab. Fusión.',
    debriefVictory: 'Soberano Anulador neutralizado. ¡Corredor de señal AEGIS-9 despejado!',
    debriefExtraction: (s) => `Extracción de emergencia completada en Sector 0${s}. Fragmentos asegurados.`,
    debriefDefeat: (s) => `Núcleo AEGIS-9 sobrecargado en Sector 0${s}. Subiendo telemetría de investigación.`,
  },
  fr: {
    sectorTitles: {
      1: 'SECTEUR 01 // BRÈCHE PÉRIMÉTRIQUE',
      2: 'SECTEUR 02 // ESCALADE BLINDÉE',
      3: 'SECTEUR 03 // GARDIEN AEGIS & EXTRACTION',
      4: 'SECTEUR 04 // VAGUE PLASMA DU VIDE',
      5: 'SECTEUR 05 // INCURSION VORTEX',
      6: 'SECTEUR 06 // SOUVERAIN ANNULATEUR',
    },
    sectorIntros: {
      1: 'Relais AEGIS-9 sondé par l’Essaim Annulateur. Protégez le Cœur Quantique et récupérez la télémétrie.',
      2: 'Phalanges Hex blindées en orbite externe. Surveillez leurs ailes avant qu’elles ne piquent.',
      3: 'Gardien Aegis d’élite en approche avec escorte. Vainquez-le pour ouvrir la fenêtre d’Extraction.',
      4: 'Les Flèches Corruptrices tirent des Orbes du Vide lents vers le Cœur. Interceptez-les avec vos pulsations ou drones !',
      5: 'Le Gardien Vortex compresse le périmètre orbital. Tenez bon : le vaisseau amiral Souverain suit de près.',
      6: 'Votre balise frontalière s’éteint ce soir, Commandant. Livrez le Cœur à l’Armada.',
    },
    bossAlert: 'ALERTE : Cuirassé Souverain en approche finale. Tous les systèmes en poste de combat !',
    operatorReplies: {
      op_conductor: {
        1: 'Réseau calibré. Laissez leurs éclaireurs se grouper : mes arcs adorent les essaims.',
        2: 'Leur blindage conduit encore mieux la foudre entre leurs ailiers.',
        3: 'Un porteur de bouclier Aegis ? Je vais court-circuiter ses émetteurs.',
        4: 'Projectiles du Vide détectés : un arc Shock coupera leurs liens et leurs tirs.',
        5: 'La gravité resserre leurs rangs. Moins de trajet pour mes éclairs.',
        6: 'Essaie donc, Souverain. AEGIS-9 est branché sur mon réseau !',
      },
      op_salvager: {
        1: 'Cœur stabilisé. Éloignez les Moissonneurs : chaque éclat nourrit une Fusion.',
        2: 'Les coques lourdes regorgent d’alliages. Brisons leur formation.',
        3: 'Balise d’extraction notée, AEGIS-9. Voyons d’abord ce que vaut ce Gardien.',
        4: 'Mode défense rapprochée actif. Abattez ces tirs plasma avant l’impact.',
        5: 'Tiens bon, Cœur. Encore une fusion et nous survivrons à cette orbite.',
        6: 'Nos archives, Souverain ? Viens ramasser les débris que nous laissons.',
      },
      op_overclocker: {
        1: 'Sécurités coupées. Qu’ils s’approchent : j’ai un Overclock prêt pour eux.',
        2: 'Les formations lentes sont des cibles parfaites pour une impulsion thermique.',
        3: 'Pas de repli au Secteur 3. Tranchons le Gardien et avançons.',
        4: 'Si ces tirs menacent AEGIS-9, je déclenche Overclock sur leur trajectoire.',
        5: 'Conduits en surchauffe—idéal avant le duel contre le vaisseau amiral.',
        6: 'Garde ton discours, Souverain. Regarde ta coque fondre.',
      },
      op_architect: {
        1: 'Drones d’escorte en patrouille et mines armées. AEGIS-9 ne tombera pas.',
        2: 'Laissez les Bastions entrer dans le champ de mines. Le périmètre tient.',
        3: 'Protocoles citadelle en ligne. Les drones protègent le Cœur.',
        4: 'Nos drones interceptent automatiquement les projectiles du Vide.',
        5: 'Resserrement de l’orbite défensive. Tenez l’anneau intérieur !',
        6: 'AEGIS-9 est une forteresse, Souverain. Brise-toi sur nos murs.',
      },
    },
    levelQuips: {
      op_conductor: [
        'Harmoniques en hausse : choisissez un module à arcs en chaîne.',
        'Efficacité réseau accrue. Coupez les liens avec Shock.',
        'Liaison synchronisée pour la prochaine vague.',
      ],
      op_salvager: [
        'Télémétrie décodée ! Chaque module rapproche une Fusion.',
        'Récupération propre. Équilibrez passifs et évolutions.',
        'Réacteur stable. Améliorons la liaison tactique.',
      ],
      op_overclocker: [
        'Plus de puissance, sans hésiter. Augmentons les dégâts.',
        'Chaleur en hausse—punissez les escadrons en piqué.',
        'Bon rythme. Encore un module pour broyer l’escorte.',
      ],
      op_architect: [
        'Matrice défensive étendue. Renforcez le périmètre.',
        'Nouveau schéma compilé : drones, mines et contrôle de zone.',
        'Fortification renforcée. AEGIS-9 tient bon.',
      ],
    },
    levelCoreCritical: 'ALERTE : Cœur sous 35% d’intégrité—priorisez la défense ou la réparation !',
    levelBossActive: 'Les boucliers du Souverain alternent vite—frappez sa phase Exposée et détruisez ses Orbes !',
    levelFusionReady: 'Seuil de synthèse atteint : deux armes sont prêtes pour le Labo Fusion.',
    debriefVictory: 'Souverain Annulateur neutralisé. Le corridor AEGIS-9 est sécurisé !',
    debriefExtraction: (s) => `Extraction d’urgence réussie au Secteur 0${s}. Éclats sécurisés.`,
    debriefDefeat: (s) => `Cœur AEGIS-9 surchargé au Secteur 0${s}. Télémétrie transférée à la Recherche.`,
  },
  de: {
    sectorTitles: {
      1: 'SEKTOR 01 // PERIMETERBRUCH',
      2: 'SEKTOR 02 // GEPANZERTER VORSTOSS',
      3: 'SEKTOR 03 // AEGIS-WÄCHTER & EXTRAKTION',
      4: 'SEKTOR 04 // LEEREN-PLASMA-WELLE',
      5: 'SEKTOR 05 // VORTEX-INVASION',
      6: 'SEKTOR 06 // NULLIFIER-SOUVERÄN',
    },
    sectorIntros: {
      1: 'Grenzstation AEGIS-9 unter Schwarm-Angriff. Schütze den Quantenkern und sammle Telemetrie-Splitter.',
      2: 'Gepanzerte Hex-Phalanxen im äußeren Orbit. Beobachte ihre Formation vor den Sturzflügen.',
      3: 'Elite-Aegis-Wächter mit Eskorten im Anflug. Besiege ihn für das Notfall-Extraktionsfenster.',
      4: 'Korruptor-Türme feuern langsame Leeren-Bolzen auf den Kern. Fange sie mit Pulsen oder Drohnen ab!',
      5: 'Vortex-Wächter komprimiert den Orbit. Halte durch—das Souverän-Flaggschiff folgt direkt dahinter.',
      6: 'Dein Relais endet heute Nacht, Kommandant. Überlasse den Kern der Nullifier-Armada.',
    },
    bossAlert: 'ALARM: Flaggschiff der Souverän-Klasse im Endanflug. Alle Systeme auf Gefechtsstation!',
    operatorReplies: {
      op_conductor: {
        1: 'Lichtbogennetz kalibriert. Lass sie sich sammeln—meine Blitze lieben dichte Schwärme.',
        2: 'Dicke Panzerung leitet Spannung nur besser zwischen ihren Flügelmännern.',
        3: 'Ein Aegis-Schildträger? Ich schließe seine Emitter kurz.',
        4: 'Leeren-Bolzen im Anflug—ein Schockbogen kappt Verbindung und Schusslinie.',
        5: 'Gravitationsfelder ziehen sie enger zusammen. Spart meinen Blitzen den Weg.',
        6: 'Versuch es ruhig, Souverän. AEGIS-9 hängt direkt an meinem Netz!',
      },
      op_salvager: {
        1: 'Kern stabilisiert. Halte die Sammler fern—jeder Splitter bringt eine Fusion näher.',
        2: 'Schwere Hüllen liefern reiche Legierungen. Brechen wir den Keil früh.',
        3: 'Extraktionssignal registriert, AEGIS-9. Knacken wir zuerst den Wächter.',
        4: 'Punktverteidigung aktiv. Schieße die Plasmabolzen ab, bevor sie den Kern treffen.',
        5: 'Durchhalten, Kern. Noch eine saubere Fusion und wir überstehen den Orbit.',
        6: 'Du willst unsere Archive, Souverän? Hol dir den Schrott unserer Waffen.',
      },
      op_overclocker: {
        1: 'Sicherungen raus. Lass sie anfliegen—ein Overclock wartet schon.',
        2: 'Langsame Formationen sind leichte Ziele für den Thermalstoß.',
        3: 'Kein Rückzug in Sektor 3. Direkt durch den Wächter schneiden.',
        4: 'Kommen die Bolzen zu nah an AEGIS-9, zünde ich Overclock genau darin.',
        5: 'Kerne laufen heiß—genau richtig vor dem Duell mit dem Flaggschiff.',
        6: 'Spar dir die Rede, Souverän. Sieh zu, wie deine Hülle brennt.',
      },
      op_architect: {
        1: 'Eskortdrohnen auf Patrouille, Minen scharf. AEGIS-9 fällt nicht unter meinem Kommando.',
        2: 'Lass die Bastione ins Minenfeld marschieren. Unser Ring hält.',
        3: 'Zitadellen-Protokolle aktiv. Drohnen schirmen den Kern ab.',
        4: 'Autonome Drohnen fangen Leeren-Bolzen automatisch ab.',
        5: 'Verenge den Verteidigungsring um den Kern. Haltet stand!',
        6: 'AEGIS-9 ist eine Festung, Souverän. Zerbrich an unseren Mauern.',
      },
    },
    levelQuips: {
      op_conductor: [
        'Spannung steigt—wähle ein Modul mit Kettenblitzen.',
        'Netzeffizienz hoch. Nutze Schock gegen Korruptor-Verbindungen.',
        'Zielerfassung synchronisiert für die nächste Formation.',
      ],
      op_salvager: [
        'Telemetrie entschlüsselt! Jeder Slot bringt eine Fusion näher.',
        'Saubere Bergung. Halte Passive und Evolutionen im Gleichgewicht.',
        'Reaktor stabil. Rüsten wir das Uplink präzise auf.',
      ],
      op_overclocker: [
        'Mehr Leistung, kein Zögern. Erhöhen wir den Burst-Schaden.',
        'Temperatur steigt—nimm etwas gegen Sturzflug-Gruppen.',
        'Gutes Tempo. Noch ein Upgrade gegen die Eskorten.',
      ],
      op_architect: [
        'Verteidigungsmatrix erweitert. Stärke den Kern-Perimeter.',
        'Neuer Bauplan kompiliert: Drohnen, Minen und Flächenkontrolle.',
        'Festung verstärkt. AEGIS-9 bleibt standhaft.',
      ],
    },
    levelCoreCritical: 'WARNUNG: Kern unter 35% Integrität—Verteidigung oder Reparatur priorisieren!',
    levelBossActive: 'Souverän-Schilde wechseln schnell—nutze die Exponiert-Phase und fange Bolzen ab!',
    levelFusionReady: 'Syntheseschwelle erreicht: Zwei Waffen sind bereit für das Fusionslabor.',
    debriefVictory: 'Nullifier-Souverän ausgeschaltet. Signalkorridor AEGIS-9 ist frei!',
    debriefExtraction: (s) => `Notfall-Extraktion in Sektor 0${s} abgeschlossen. Splitter gesichert.`,
    debriefDefeat: (s) => `AEGIS-9 Kern in Sektor 0${s} überladen. Forschungstelemetrie wird übertragen.`,
  },
};

function getOperatorSpeaker(operatorId: string): SpeakerMeta {
  return OPERATOR_SPEAKERS[operatorId] ?? OPERATOR_SPEAKERS.op_conductor;
}

/** Builds the localized Sector 1–6 Story Beat dialogue sequence for the active Operator. */
export function buildSectorStoryBeat(
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6,
  operatorId: string,
  locale: LocaleId = 'en'
): StoryBeatState {
  const pack = STORY_PACKS[locale] ?? STORY_PACKS.en;
  const op = getOperatorSpeaker(operatorId);
  const opReply =
    pack.operatorReplies[op.speakerId]?.[stageNumber] ??
    pack.operatorReplies.op_conductor[stageNumber];

  const leadSpeaker: SpeakerMeta =
    stageNumber === 3
      ? ENEMY_SPEAKERS.elite_aegis
      : stageNumber === 5
      ? ENEMY_SPEAKERS.elite_vortex
      : stageNumber === 6
      ? ENEMY_SPEAKERS.boss_nullifier
      : RELAY_SPEAKER;

  const lines: StoryDialogueLine[] = [
    { ...leadSpeaker, text: pack.sectorIntros[stageNumber] },
    { ...op, text: opReply },
  ];

  if (stageNumber === 6) {
    lines.unshift({ ...RELAY_SPEAKER, text: pack.bossAlert });
  }

  return {
    beatId: `sector_${stageNumber}` as StoryBeatTrigger,
    title: pack.sectorTitles[stageNumber],
    lines,
    lineIndex: 0,
  };
}

/** Selects a localized contextual 1-line comms reaction for the Level-Up Draft modal. */
export function pickLevelUpComms(params: {
  operatorId: string;
  levelReached: number;
  stageNumber: number;
  coreHpRatio: number;
  bossActive: boolean;
  fusionReady: boolean;
  locale?: LocaleId;
}): CommsSnippet {
  const pack = STORY_PACKS[params.locale ?? 'en'] ?? STORY_PACKS.en;
  const op = getOperatorSpeaker(params.operatorId);
  if (params.coreHpRatio <= 0.35) {
    return { ...RELAY_SPEAKER, text: pack.levelCoreCritical };
  }
  if (params.bossActive) {
    return { ...op, text: pack.levelBossActive };
  }
  if (params.fusionReady) {
    return { ...RELAY_SPEAKER, text: pack.levelFusionReady };
  }
  const pool = pack.levelQuips[op.speakerId] ?? pack.levelQuips.op_conductor;
  return { ...op, text: pool[Math.max(0, params.levelReached - 1) % pool.length] };
}

/** Selects a localized closing 1-line mission debrief for the Run Summary screen. */
export function pickRunDebriefComms(params: {
  operatorId: string;
  outcome: 'VICTORY' | 'EXTRACTION' | 'DEFEAT';
  stageReached: number;
  locale?: LocaleId;
}): CommsSnippet {
  const pack = STORY_PACKS[params.locale ?? 'en'] ?? STORY_PACKS.en;
  const op = getOperatorSpeaker(params.operatorId);
  if (params.outcome === 'VICTORY') {
    return { ...op, text: pack.debriefVictory };
  }
  if (params.outcome === 'EXTRACTION') {
    return { ...RELAY_SPEAKER, text: pack.debriefExtraction(params.stageReached) };
  }
  return { ...RELAY_SPEAKER, text: pack.debriefDefeat(params.stageReached) };
}
