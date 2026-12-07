// 4-Language (EN / ES / FR / DE) concise, plain-language copy for all 28 Tactical Skill Tree nodes
import { TACTICAL_SKILL_MAP } from '../domain/skillTreeRegistry';
import type { LocaleId } from './types';

export interface LocalizedSkillCopy {
  title: string;
  desc: string;
}

export const SKILL_TREE_LOCALES: Record<LocaleId, Record<string, LocalizedSkillCopy>> = {
  en: {
    cit_hull_plating: { title: 'Reinforced Hull', desc: '+12 max Core HP per rank and repairs 12 HP now.' },
    cit_turret_cadence: { title: 'Auto-Loader', desc: 'Station turrets and drones fire 10% faster per rank.' },
    cit_paint_focus: { title: 'Focus Fire', desc: 'Marked enemies take +10% extra damage per rank.' },
    cit_shield_capacitor: { title: 'Pulse Barrier', desc: 'Auto-activates a 2.2s Core shield every 24s (20s at rank 2).' },
    cit_extra_wingman: { title: 'Escort Wing', desc: 'Adds +1 orbital escort drone around the Core per rank.' },
    cit_nanite_repair: { title: 'Repair Nanites', desc: 'Heals +1 Core HP every 28 kills (22 kills at rank 2).' },
    cit_bastion_capstone: { title: 'Aegis Bastion', desc: '+25% turret & drone damage and +20 max Core HP.' },

    ars_weapon_power: { title: 'Heavy Ordnance', desc: 'All weapons deal +9% more damage per rank.' },
    ars_rapid_cycle: { title: 'Rapid Cycling', desc: 'All weapons recharge 7% faster per rank.' },
    ars_high_velocity: { title: 'Rail Velocity', desc: 'Projectiles fly 14% faster and reach farther per rank.' },
    ars_blast_payload: { title: 'Wide Warheads', desc: 'Explosions, novas, and mines grow 12% wider per rank.' },
    ars_arc_conduit: { title: 'Arc Conduit', desc: 'Chain lightning jumps 18% farther per rank.' },
    ars_status_amplifier: { title: 'Status Overdrive', desc: '+1 max Burn, Shock, or Corrupt stack per rank.' },
    ars_hypervelocity_capstone: { title: 'Hyper-Velocity', desc: 'Shots pierce +1 target and fire +1 bonus projectile.' },

    rea_coolant_loop: { title: 'Coolant Loop', desc: 'Overclock recharges 10% faster per rank.' },
    rea_shockwave_span: { title: 'Wide Pulse', desc: 'Overclock blast radius grows +14% per rank.' },
    rea_emp_output: { title: 'Surge Output', desc: 'Overclock deals +18% more damage per rank.' },
    rea_quick_charge: { title: 'Fast Capacitor', desc: 'Hold-to-Overclock charges 15% faster per rank.' },
    rea_aegis_deflector: { title: 'Bolt Deflector', desc: 'Destroying enemy shots grants +0.8s Core shield per rank.' },
    rea_void_siphon: { title: 'Void Siphon', desc: 'Need 1 fewer Leech kill to heal the Core per rank.' },
    rea_singularity_capstone: { title: 'Singularity Surge', desc: 'Overclock pulls foes inward and triggers a twin blast.' },

    rec_tractor_field: { title: 'Tractor Field', desc: 'Pulls XP shards from +28px farther away per rank.' },
    rec_xp_telemetry: { title: 'XP Uplift', desc: 'Absorbed shards give +12% more XP per rank.' },
    rec_wide_scanner: { title: 'Wide Scanner', desc: 'Cursor targeting ring grows +14% wider per rank.' },
    rec_lock_persistence: { title: 'Sticky Lock', desc: 'Target marks stay active +0.8s longer per rank.' },
    rec_precision_crits: { title: 'Weakpoint Lock', desc: '+10% crit chance against marked enemies per rank.' },
    rec_reroll_cache: { title: 'Tactical Cache', desc: '+1 reroll now plus bonus rerolls on future level-ups.' },
    rec_void_mastery_capstone: { title: 'Void Mastery', desc: '+25% shard & XP gain and +1 active weapon slot.' },
  },
  es: {
    cit_hull_plating: { title: 'Casco Reforzado', desc: '+12 vida máx. del Núcleo por rango y cura 12 al instante.' },
    cit_turret_cadence: { title: 'Autocargador', desc: 'Torretas y drones disparan un 10% más rápido por rango.' },
    cit_paint_focus: { title: 'Fuego Concentrado', desc: 'Enemigos marcados reciben +10% de daño por rango.' },
    cit_shield_capacitor: { title: 'Barrera de Pulso', desc: 'Activa un escudo de 2.2s cada 24s (20s en rango 2).' },
    cit_extra_wingman: { title: 'Ala Escolta', desc: 'Despliega +1 dron escolta orbital por rango.' },
    cit_nanite_repair: { title: 'Nanobots', desc: 'Repara +1 vida del Núcleo cada 28 bajas (22 en rango 2).' },
    cit_bastion_capstone: { title: 'Bastión Aegis', desc: '+25% daño de torretas/drones y +20 vida máx. del Núcleo.' },

    ars_weapon_power: { title: 'Artillería Pesada', desc: 'Todas las armas causan +9% de daño por rango.' },
    ars_rapid_cycle: { title: 'Ciclo Rápido', desc: 'Todas las armas recargan un 7% más rápido por rango.' },
    ars_high_velocity: { title: 'Velocidad de Riel', desc: 'Proyectiles 14% más rápidos y con mayor alcance por rango.' },
    ars_blast_payload: { title: 'Ojivas Amplias', desc: 'Explosiones, novas y minas crecen un 12% por rango.' },
    ars_arc_conduit: { title: 'Conducto de Arco', desc: 'Rayos en cadena saltan un 18% más lejos por rango.' },
    ars_status_amplifier: { title: 'Sobrecarga de Estado', desc: '+1 acumulación máx. de Fuego, Choque o Corrupción.' },
    ars_hypervelocity_capstone: { title: 'Hipervelocidad', desc: 'Los disparos atraviesan +1 objetivo y lanzan +1 proyectil.' },

    rea_coolant_loop: { title: 'Circuito Frío', desc: 'Overclock recarga un 10% más rápido por rango.' },
    rea_shockwave_span: { title: 'Onda Amplia', desc: 'El radio de Overclock crece +14% por rango.' },
    rea_emp_output: { title: 'Salida PEM', desc: 'Overclock inflige +18% más de daño por rango.' },
    rea_quick_charge: { title: 'Condensador Rápido', desc: 'Mantener Overclock carga un 15% más rápido por rango.' },
    rea_aegis_deflector: { title: 'Deflector de Rayos', desc: 'Interceptar disparos da +0.8s de escudo al Núcleo por rango.' },
    rea_void_siphon: { title: 'Sifón del Vacío', desc: 'Requiere 1 baja drenada menos para curar el Núcleo.' },
    rea_singularity_capstone: { title: 'Pulso Singular', desc: 'Overclock atrae enemigos al centro y detona doble onda.' },

    rec_tractor_field: { title: 'Campo Tractor', desc: 'Atrae fragmentos de XP desde +28px más lejos por rango.' },
    rec_xp_telemetry: { title: 'Impulso de XP', desc: 'Los fragmentos absorbidos dan +12% más de XP por rango.' },
    rec_wide_scanner: { title: 'Escáner Amplio', desc: 'El anillo de marcado del cursor crece +14% por rango.' },
    rec_lock_persistence: { title: 'Fijación Tenaz', desc: 'Las marcas de objetivo duran +0.8s más por rango.' },
    rec_precision_crits: { title: 'Punto Débil', desc: '+10% prob. de crítico contra enemigos marcados por rango.' },
    rec_reroll_cache: { title: 'Reserva Táctica', desc: '+1 reintento ahora y reintentos extra al subir de nivel.' },
    rec_void_mastery_capstone: { title: 'Maestría del Vacío', desc: '+25% fragmentos y XP, además de +1 ranura de arma.' },
  },
  fr: {
    cit_hull_plating: { title: 'Coque Renforcée', desc: '+12 PV max du Cœur par rang et soigne 12 PV.' },
    cit_turret_cadence: { title: 'Chargeur Auto', desc: 'Tourelles et drones tirent 10% plus vite par rang.' },
    cit_paint_focus: { title: 'Tir Concentré', desc: 'Les ennemis marqués subissent +10% de dégâts par rang.' },
    cit_shield_capacitor: { title: 'Barrière Impulsion', desc: 'Active un bouclier de 2,2s toutes les 24s (20s au rang 2).' },
    cit_extra_wingman: { title: 'Escadrille Escorte', desc: 'Ajoute +1 drone d’escorte orbital par rang.' },
    cit_nanite_repair: { title: 'Nanites Réparateurs', desc: 'Soigne +1 PV du Cœur tous les 28 éliminés (22 au rang 2).' },
    cit_bastion_capstone: { title: 'Bastion Aegis', desc: '+25% dégâts tourelles/drones et +20 PV max du Cœur.' },

    ars_weapon_power: { title: 'Armement Lourd', desc: 'Toutes les armes infligent +9% de dégâts par rang.' },
    ars_rapid_cycle: { title: 'Cycle Rapide', desc: 'Toutes les armes se rechargent 7% plus vite par rang.' },
    ars_high_velocity: { title: 'Vélocité Rail', desc: 'Projectiles 14% plus rapides et portée accrue par rang.' },
    ars_blast_payload: { title: 'Ogives Larges', desc: 'Explosions, novas et mines +12% plus larges par rang.' },
    ars_arc_conduit: { title: 'Conduit d’Arc', desc: 'Les arcs électriques sautent 18% plus loin par rang.' },
    ars_status_amplifier: { title: 'Surcharge Statut', desc: '+1 cumul max de Brûlure, Choc ou Corruption par rang.' },
    ars_hypervelocity_capstone: { title: 'Hyper-Vélocité', desc: 'Les tirs percent +1 cible et lancent +1 projectile bonus.' },

    rea_coolant_loop: { title: 'Boucle Froide', desc: 'Overclock se recharge 10% plus vite par rang.' },
    rea_shockwave_span: { title: 'Onde Large', desc: 'Le rayon d’Overclock augmente de +14% par rang.' },
    rea_emp_output: { title: 'Puissance IEM', desc: 'Overclock inflige +18% de dégâts en plus par rang.' },
    rea_quick_charge: { title: 'Condensateur Vif', desc: 'Maintien Overclock charge 15% plus vite par rang.' },
    rea_aegis_deflector: { title: 'Déflecteur', desc: 'Intercepter des tirs donne +0,8s de bouclier Cœur par rang.' },
    rea_void_siphon: { title: 'Siphon du Vide', desc: '1 élimination drainée en moins pour soigner le Cœur.' },
    rea_singularity_capstone: { title: 'Singularité', desc: 'Overclock attire les ennemis et déclenche une double onde.' },

    rec_tractor_field: { title: 'Champ Tracteur', desc: 'Attire les éclats d’XP de +28px plus loin par rang.' },
    rec_xp_telemetry: { title: 'Boost d’XP', desc: 'Les éclats absorbés donnent +12% d’XP par rang.' },
    rec_wide_scanner: { title: 'Scanner Large', desc: 'L’anneau de ciblage grandit de +14% par rang.' },
    rec_lock_persistence: { title: 'Verrou Tenace', desc: 'Les marques de cible durent +0,8s de plus par rang.' },
    rec_precision_crits: { title: 'Point Faible', desc: '+10% de chance de critique sur cibles marquées par rang.' },
    rec_reroll_cache: { title: 'Cache Tactique', desc: '+1 relance immédiate et des relances bonus par niveau.' },
    rec_void_mastery_capstone: { title: 'Maîtrise du Vide', desc: '+25% éclats & XP et +1 emplacement d’arme actif.' },
  },
  de: {
    cit_hull_plating: { title: 'Verstärkte Hülle', desc: '+12 max. Kern-LP pro Rang und heilt sofort 12 LP.' },
    cit_turret_cadence: { title: 'Autolader', desc: 'Geschütze & Drohnen feuern 10% schneller pro Rang.' },
    cit_paint_focus: { title: 'Fokusfeuer', desc: 'Markierte Gegner erhalten +10% Schaden pro Rang.' },
    cit_shield_capacitor: { title: 'Impulsbarriere', desc: 'Aktiviert alle 24s (20s auf Rang 2) einen 2,2s Kernschild.' },
    cit_extra_wingman: { title: 'Eskort-Flügel', desc: 'Startet +1 orbitale Eskortdrohne pro Rang.' },
    cit_nanite_repair: { title: 'Reparatur-Naniten', desc: 'Heilt +1 Kern-LP alle 28 Abschüsse (22 auf Rang 2).' },
    cit_bastion_capstone: { title: 'Aegis-Bastion', desc: '+25% Geschütz-/Drohnenschaden und +20 max. Kern-LP.' },

    ars_weapon_power: { title: 'Schwere Munition', desc: 'Alle Waffen verursachen +9% mehr Schaden pro Rang.' },
    ars_rapid_cycle: { title: 'Schnellzyklus', desc: 'Alle Waffen laden 7% schneller nach pro Rang.' },
    ars_high_velocity: { title: 'Rail-Tempo', desc: 'Projektile fliegen 14% schneller und weiter pro Rang.' },
    ars_blast_payload: { title: 'Breitsprengkopf', desc: 'Explosionen, Novas & Minen +12% größer pro Rang.' },
    ars_arc_conduit: { title: 'Lichtbogenleiter', desc: 'Kettenblitze springen 18% weiter pro Rang.' },
    ars_status_amplifier: { title: 'Status-Overdrive', desc: '+1 max. Stapel für Brand, Schock & Korruption pro Rang.' },
    ars_hypervelocity_capstone: { title: 'Hypergeschwindigkeit', desc: 'Schüsse durchschlagen +1 Ziel und feuern +1 Bonusprojektil.' },

    rea_coolant_loop: { title: 'Kühlkreislauf', desc: 'Overclock lädt 10% schneller auf pro Rang.' },
    rea_shockwave_span: { title: 'Breitimpuls', desc: 'Overclock-Radius wächst um +14% pro Rang.' },
    rea_emp_output: { title: 'EMP-Ausstoß', desc: 'Overclock verursacht +18% mehr Schaden pro Rang.' },
    rea_quick_charge: { title: 'Schnellkondensator', desc: 'Halten für Overclock lädt 15% schneller pro Rang.' },
    rea_aegis_deflector: { title: 'Schuss-Deflektor', desc: 'Abgefangene Schüsse geben +0,8s Kernschild pro Rang.' },
    rea_void_siphon: { title: 'Leeren-Siphon', desc: '1 Entzugs-Abschuss weniger nötig zur Kernheilung.' },
    rea_singularity_capstone: { title: 'Singularitätsstoß', desc: 'Overclock zieht Gegner an und zündet eine Doppelwelle.' },

    rec_tractor_field: { title: 'Traktorfeld', desc: 'Zieht XP-Splitter aus +28px größerer Distanz pro Rang.' },
    rec_xp_telemetry: { title: 'XP-Boost', desc: 'Absorbierte Splitter geben +12% mehr XP pro Rang.' },
    rec_wide_scanner: { title: 'Breitscanner', desc: 'Der Zielmarkierungsring wächst um +14% pro Rang.' },
    rec_lock_persistence: { title: 'Dauer-Markierung', desc: 'Zielmarkierungen bleiben +0,8s länger aktiv pro Rang.' },
    rec_precision_crits: { title: 'Schwachstelle', desc: '+10% Krit-Chance gegen markierte Ziele pro Rang.' },
    rec_reroll_cache: { title: 'Taktik-Vorrat', desc: '+1 Neu-Wurf sofort plus Bonus-Würfe bei Stufenaufstiegen.' },
    rec_void_mastery_capstone: { title: 'Leeren-Meisterschaft', desc: '+25% Splitter & XP und +1 aktiver Waffenslot.' },
  },
};

/** Resolves localized title and concise plain description for any Tactical Skill node. */
export function getLocalizedSkillCopy(locale: LocaleId, skillId: string): LocalizedSkillCopy {
  const byLoc = SKILL_TREE_LOCALES[locale]?.[skillId] ?? SKILL_TREE_LOCALES.en[skillId];
  if (byLoc) return byLoc;
  const def = TACTICAL_SKILL_MAP.get(skillId);
  return {
    title: def?.titleFallback ?? skillId,
    desc: def?.descFallback ?? '',
  };
}
