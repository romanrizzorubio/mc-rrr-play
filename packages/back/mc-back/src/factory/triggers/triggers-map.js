import {
    TRIGGER_ATTACHED_ACTIVATES,
    TRIGGER_ATTACHED_DEFEAT,
    TRIGGER_ATTACHED_GET_ATTACK,
    TRIGGER_ATTACHED_GET_ATTACK_CONSEQUENCIAL,
    TRIGGER_ATTACHED_GET_TRAITS,
    TRIGGER_ATTACHED_GET_THWART,
    TRIGGER_ATTACHED_TAKES_DAMAGE,
    TRIGGER_ATTACHED_WOULD_ATTACK,
    TRIGGER_ATTACHED_WOULD_DEALT_DAMAGE,
    TRIGGER_BOOST_REVEALED,
    TRIGGER_BOOST_ICONS_COUNTED,
    TRIGGER_ABILITY_COST,
    TRIGGER_ABILITY_RESOLVED,
    TRIGGER_CHARACTER_DEFEATED,
    TRIGGER_CHARACTER_ATTACKED,
    TRIGGER_CHARACTER_DEFENDED_ATTACK,
    TRIGGER_CHARACTER_GET_HIT_POINTS,
    TRIGGER_CHARACTER_GET_ATTACK,
    TRIGGER_CHARACTER_GET_ATTACK_CONSEQUENCIAL,
    TRIGGER_CHARACTER_GET_KEYWORD,
    TRIGGER_CHARACTER_GET_RETALIATE,
    TRIGGER_CHARACTER_GET_THWART,
    TRIGGER_SCHEME_GET_THWART,
    TRIGGER_SIDE_SCHEME_DEFEATED,
    TRIGGER_CHARACTER_SCHEMES,
    TRIGGER_CHARACTER_TAKES_DAMAGE,
    TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE,
    TRIGGER_CHARACTER_WOULD_BE_DEFEATED,
    TRIGGER_CHARACTER_WOULD_READY,
    TRIGGER_CHARACTER_READIED,
    TRIGGER_CONDITION_GET_DEFENSE,
    TRIGGER_CONDITION_GET_TRAITS,
    TRIGGER_END_PLAY_CARD,
    TRIGGER_CARD_ENTER_PLAY,
    TRIGGER_ENCOUNTER_REVEAL,
    TRIGGER_ENEMY_ATTACKS,
    TRIGGER_ENEMY_ATTACKS_YOU,
    TRIGGER_ENCOUNTER_ABILITY_RESOLVED,
    TRIGGER_ENGAGE_HERO,
    TRIGGER_ENGAGE_PLAYER,
    TRIGGER_FACEDOWN_CARD,
    TRIGGER_INSTANT,
    TRIGGER_HERO_DEFENDS_ATTACK,
    TRIGGER_HERO_DEFENDED_ATTACK,
    TRIGGER_INITIAL_PLAYER_CHANGED,
    TRIGGER_MAIN_SCHEME_COMPLETED,
    TRIGGER_MAIN_SCHEME_WOULD_COMPLETE,
    TRIGGER_PHASE_ENDS,
    TRIGGER_PLACE_DAMAGE,
    TRIGGER_PLACE_THREAT,
    TRIGGER_PLAY_CARD,
    TRIGGER_PLAYER_CAN_THWART,
    TRIGGER_PLAYER_CAN_READY,
    TRIGGER_PLAYER_CAN_FLIP,
    TRIGGER_PLAYER_CAN_PLAY,
    TRIGGER_PLAYER_DECK_CYCLED,
    TRIGGER_SUPERHERO_FLIPS,
    TRIGGER_YOUR_SUPERHERO_FLIPS,
    TRIGGER_PLAYER_TURN_START,
    TRIGGER_PLAYER_TURN_END,
    TRIGGER_ROUND_ENDS,
    TRIGGER_REMOVE_DAMAGE,
    TRIGGER_REMOVE_THREAT,
    TRIGGER_MOVE_DAMAGE,
    TRIGGER_MOVE_COUNTERS,
    TRIGGER_MOVE_THREAT,
    TRIGGER_SURGE,
    TRIGGER_THIS_ATTACK,
    TRIGGER_THIS_ACTIVATES,
    TRIGGER_THIS_COUNTERS_REMOVED,
    TRIGGER_THIS_DEFEAT,
    TRIGGER_THIS_DEFEAT_MINION,
    TRIGGER_THIS_ENGAGES,
    TRIGGER_THIS_END_PLAY_CARD,
    TRIGGER_THIS_FLIP,
    TRIGGER_THIS_GET_THWART,
    TRIGGER_THIS_GET_ATTACK,
    TRIGGER_THIS_GET_SCHEME,
    TRIGGER_THIS_PLAY_CARD,
    TRIGGER_THIS_SCHEME,
    TRIGGER_THIS_SPEND,
    TRIGGER_THIS_THWARTS,
    TRIGGER_TREACHERY_REVEAL,
    TRIGGER_VILLAIN_ACTIVATES,
    TRIGGER_VILLAIN_ATTACKS,
    TRIGGER_VILLAIN_ATTACKS_YOU,
    TRIGGER_VILLAIN_PHASE_START,
    TRIGGER_VILLAIN_PHASE_STEP,
    TRIGGER_VILLAIN_SCHEMES,
    TRIGGER_YOU_ANY_ATTACK,
    TRIGGER_ALLY_ATTACK,
    TRIGGER_YOU_ALLY_ATTACK,
    TRIGGER_YOU_ANY_THWART,
    TRIGGER_YOU_ATTACK,
    TRIGGER_YOU_DEAL_DAMAGE,
    TRIGGER_YOU_DEALT_EXCESS_DAMAGE,
    TRIGGER_YOU_WOULD_DEAL_EXCESS_DAMAGE,
    TRIGGER_YOU_BASIC_ATTACK,
    TRIGGER_YOU_BASIC_DEFENSE,
    TRIGGER_YOU_BASIC_THWART,
    TRIGGER_YOU_DEFEAT_MINION,
    TRIGGER_YOU_DEFEAT_SIDE_SCHEME,
    TRIGGER_WOULD_PLACE_THREAT,
    TRIGGER_WOULD_ADD_ACCELERATION_TOKEN,
    TRIGGER_YOU_PLAY_CARD,
    TRIGGER_YOU_PLAY_CARD_COST,
    TRIGGER_YOU_END_PLAY_CARD,
    TRIGGER_YOUR_DECK_EMPTY,
    TRIGGER_YOUR_HERO_ATTACK_DEFEAT_ENEMY,
    TRIGGER_YOUR_HERO_GET_ATTACK,
    TRIGGER_YOUR_HERO_GET_DEFENSE,
    TRIGGER_YOUR_HERO_GET_RETALIATE,
    TRIGGER_GET_HAND_SIZE,
    TRIGGER_YOUR_HERO_GET_HIT_POINTS,
    TRIGGER_YOUR_HERO_GET_THWART,
    TRIGGER_YOUR_ALTEREGO_GET_RECOVERY,
    TRIGGER_YOUR_PLAYER_GET_MAX_ALLIES,
    TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED,
    TRIGGER_YOUR_SUPERHERO_GET_TRAITS,
} from 'mc-shared';
import {AttachedActivatesTrigger} from '../../triggers/attached-activates-trigger.js';
import {AttachedDefeatTrigger} from '../../triggers/attached-defeat-trigger.js';
import {AttachedGetTraitsTrigger} from '../../triggers/attached-get-traits-trigger.js';
import {AbilityResolvedTrigger} from '../../triggers/ability-resolved-trigger.js';
import {CharacterDefeatedTrigger} from '../../triggers/character-defeated-trigger.js';
import {CharacterAttackedTrigger} from '../../triggers/character-attacked-trigger.js';
import {CharacterDefendedAttackTrigger} from '../../triggers/character-defended-attack-trigger.js';
import {CharacterWouldReadyTrigger} from '../../triggers/character-would-ready-trigger.js';
import {AttachedGetStatTrigger} from '../../triggers/attached-get-stat-trigger.js';
import {AttachedTakesDamageTrigger} from '../../triggers/attached-takes-damage-trigger.js';
import {AttachedWouldAttackTrigger} from '../../triggers/attached-would-attack-trigger.js';
import {
    AttachedWouldDealtDamageTrigger
} from '../../triggers/attached-would-dealt-damage-trigger.js';
import {ConditionGetDefenseTrigger} from '../../triggers/condition-get-defense-trigger.js';
import {ConditionGetTraitsTrigger} from '../../triggers/condition-get-traits-trigger.js';
import {EndPlayCardTrigger} from '../../triggers/end-play-card-trigger.js';
import {
    CardEnterPlayTrigger
} from '../../triggers/card-enter-play-trigger.js';
import {EncounterRevealTrigger} from '../../triggers/encounter-reveal-trigger.js';
import {EnemyAttacksYouTrigger} from '../../triggers/enemy-attacks-you-trigger.js';
import {
    EncounterAbilityResolvedTrigger
} from '../../triggers/encounter-ability-resolved-trigger.js';
import {EngageHeroTrigger} from '../../triggers/engage-hero-trigger.js';
import {EngagePlayerTrigger} from '../../triggers/engage-player-trigger.js';
import {FacedownCardTrigger} from '../../triggers/facedown-card-trigger.js';
import {InstantTrigger} from '../../triggers/instant-trigger.js';
import {CharacterSchemesTrigger} from '../../triggers/character-schemes-trigger.js';
import {
    MainSchemeCompletedTrigger
} from '../../triggers/main-scheme-completed-trigger.js';
import {
    MainSchemeWouldCompleteTrigger
} from '../../triggers/main-scheme-would-complete-trigger.js';
import {PhaseEndsTrigger} from '../../triggers/phase-ends-trigger.js';
import {RoundEndsTrigger} from '../../triggers/round-ends-trigger.js';
import {PlaceThreatTrigger} from '../../triggers/place-threat-trigger.js';
import {PlayCardTrigger} from '../../triggers/play-card-trigger.js';
import {PlayerTurnStartTrigger} from '../../triggers/player-turn-start-trigger.js';
import {PlayerTurnEndTrigger} from '../../triggers/player-turn-end-trigger.js';
import {ThisAttackTrigger} from '../../triggers/this-attack-trigger.js';
import {ThisActivatesTrigger} from '../../triggers/this-activates-trigger.js';
import {ThisDefeatTrigger} from '../../triggers/this-defeat-trigger.js';
import {ThisDefeatMinionTrigger} from '../../triggers/this-defeat-minion-trigger.js';
import {ThisEngagesTrigger} from '../../triggers/this-engages-trigger.js';
import {ThisEndPlayCardTrigger} from '../../triggers/this-end-play-card-trigger.js';
import {ThisFlipTrigger} from '../../triggers/this-flip-trigger.js';
import {ThisGetThwartTrigger} from '../../triggers/this-get-thwart-trigger.js';
import {ThisGetAttackTrigger} from '../../triggers/this-get-attack-trigger.js';
import {ThisGetSchemeTrigger} from '../../triggers/this-get-scheme-trigger.js';
import {ThisPlayCardTrigger} from '../../triggers/this-play-card-trigger.js';
import {ThisSpendTrigger} from '../../triggers/this-spend-trigger.js';
import {ThisSchemeTrigger} from '../../triggers/this-scheme-trigger.js';
import {ThisThwartsTrigger} from '../../triggers/this-thwarts-trigger.js';
import {
    CharacterGetHitPointsTrigger
} from '../../triggers/character-get-hit-points-trigger.js';
import {CharacterGetAttackTrigger} from '../../triggers/character-get-attack-trigger.js';
import {CharacterGetKeywordTrigger} from '../../triggers/character-get-keyword-trigger.js';
import {SchemeGetThwartTrigger} from '../../triggers/scheme-get-thwart-trigger.js';
import {
    CharacterWouldBeDefeatedTrigger
} from '../../triggers/character-would-be-defeated-trigger.js';
import {
    CharacterWouldTakeDamageTrigger
} from '../../triggers/character-would-take-damage-trigger.js';
import {
    CharacterTakesDamageTrigger
} from '../../triggers/character-takes-damage-trigger.js';
import {
    ThisCountersRemovedTrigger
} from '../../triggers/this-counters-removed-trigger.js';
import {HeroDefendsAttackTrigger} from '../../triggers/hero-defends-attack-trigger.js';
import {HeroDefendedAttackTrigger} from '../../triggers/hero-defended-attack-trigger.js';
import {TreacheryRevealTrigger} from '../../triggers/treachery-reveal-trigger.js';
import {VillainAttacksTrigger} from '../../triggers/villain-attacks-trigger.js';
import {VillainAttacksYouTrigger} from '../../triggers/villain-attacks-you-trigger.js';
import {VillainActivatesTrigger} from '../../triggers/villain-activates-trigger.js';
import {VillainSchemesTrigger} from '../../triggers/villain-schemes-trigger.js';
import {WouldPlaceThreatTrigger} from '../../triggers/would-place-threat-trigger.js';
import {
    WouldAddAccelerationTokenTrigger
} from '../../triggers/would-add-acceleration-token-trigger.js';
import {YouAnyAttackTrigger} from '../../triggers/you-any-attack-trigger.js';
import {YouAllyAttackTrigger} from '../../triggers/you-ally-attack-trigger.js';
import {YouAnyThwartTrigger} from '../../triggers/you-any-thwart-trigger.js';
import {YouAttackTrigger} from '../../triggers/you-attack-trigger.js';
import {YouDealDamageTrigger} from '../../triggers/you-deal-damage-trigger.js';
import {
    YouDealtExcessDamageTrigger
} from '../../triggers/you-dealt-excess-damage-trigger.js';
import {YouBasicAttackTrigger} from '../../triggers/you-basic-attack-trigger.js';
import {YouBasicDefenseTrigger} from '../../triggers/you-basic-defense-trigger.js';
import {YouBasicThwartTrigger} from '../../triggers/you-basic-thwart-trigger.js';
import {YouDefeatMinionTrigger} from '../../triggers/you-defeat-minion-trigger.js';
import {YouDefeatSideSchemeTrigger} from '../../triggers/you-defeat-side-scheme-trigger.js';
import {YouPlayCardTrigger} from '../../triggers/you-play-card-trigger.js';
import {YouEndPlayCardTrigger} from '../../triggers/you-end-play-card-trigger.js';
import {YourDeckEmptyTrigger} from '../../triggers/your-deck-empty-trigger.js';
import {SurgeTrigger} from '../../triggers/surge-trigger.js';
import {Trigger} from '../../triggers/base/trigger.js';
import {
    YourHeroAttackDefeatEnemyTrigger
} from '../../triggers/your-hero-attack-defeat-enemy-trigger.js';
import {YourHeroGetAttackTrigger} from '../../triggers/your-hero-get-attack-trigger.js';
import {
    YourHeroGetRetaliateTrigger
} from '../../triggers/your-hero-get-retaliate-trigger.js';
import {YourHeroGetDefenseTrigger} from '../../triggers/your-hero-get-defense-trigger.js';
import {GetHandSizeTrigger} from '../../triggers/get-hand-size-trigger.js';
import {
    YourHeroGetHitPointsTrigger
} from '../../triggers/your-hero-get-hit-points-trigger.js';
import {YourHeroGetThwartTrigger} from '../../triggers/your-hero-get-thwart-trigger.js';
import {
    YourSuperheroGetTraitsTrigger
} from '../../triggers/your-superhero-get-traits-trigger.js';
import {
    YourAlteregoGetRecoveryTrigger
} from '../../triggers/your-alterego-get-recovery-trigger.js';
import {
    YourPlayerGetMaxAlliesTrigger
} from '../../triggers/your-player-get-max-allies-trigger.js';
import {
    YourPlayerGetMaxRestrictedTrigger
} from '../../triggers/your-player-get-max-restricted-trigger.js';
import {YourSuperheroFlipsTrigger} from '../../triggers/your-superhero-flips-trigger.js';

export const TRIGGER_MAP = {
    [TRIGGER_CHARACTER_WOULD_READY]: CharacterWouldReadyTrigger,
    [TRIGGER_CHARACTER_READIED]: Trigger,
    [TRIGGER_ATTACHED_ACTIVATES]: AttachedActivatesTrigger,
    [TRIGGER_ABILITY_COST]: InstantTrigger,
    [TRIGGER_ABILITY_RESOLVED]: AbilityResolvedTrigger,
    [TRIGGER_CHARACTER_DEFEATED]: CharacterDefeatedTrigger,
    [TRIGGER_SIDE_SCHEME_DEFEATED]: Trigger,
    [TRIGGER_ATTACHED_DEFEAT]: AttachedDefeatTrigger,
    [TRIGGER_ATTACHED_GET_ATTACK]: AttachedGetStatTrigger,
    [TRIGGER_ATTACHED_GET_ATTACK_CONSEQUENCIAL]: AttachedGetStatTrigger,
    [TRIGGER_ATTACHED_GET_TRAITS]: AttachedGetTraitsTrigger,
    [TRIGGER_ATTACHED_GET_THWART]: AttachedGetStatTrigger,
    [TRIGGER_ATTACHED_TAKES_DAMAGE]: AttachedTakesDamageTrigger,
    [TRIGGER_ATTACHED_WOULD_ATTACK]: AttachedWouldAttackTrigger,
    [TRIGGER_ATTACHED_WOULD_DEALT_DAMAGE]: AttachedWouldDealtDamageTrigger,
    [TRIGGER_BOOST_REVEALED]: Trigger,
    [TRIGGER_BOOST_ICONS_COUNTED]: Trigger,
    [TRIGGER_CHARACTER_GET_HIT_POINTS]: CharacterGetHitPointsTrigger,
    [TRIGGER_CHARACTER_ATTACKED]: CharacterAttackedTrigger,
    [TRIGGER_CHARACTER_DEFENDED_ATTACK]: CharacterDefendedAttackTrigger,
    [TRIGGER_CHARACTER_GET_ATTACK]: CharacterGetAttackTrigger,
    [TRIGGER_CHARACTER_GET_ATTACK_CONSEQUENCIAL]: CharacterGetAttackTrigger,
    [TRIGGER_CHARACTER_GET_KEYWORD]: CharacterGetKeywordTrigger,
    [TRIGGER_CHARACTER_GET_RETALIATE]: CharacterGetAttackTrigger,
    [TRIGGER_CHARACTER_GET_THWART]: CharacterGetAttackTrigger,
    [TRIGGER_SCHEME_GET_THWART]: SchemeGetThwartTrigger,
    [TRIGGER_CHARACTER_WOULD_TAKE_DAMAGE]: CharacterWouldTakeDamageTrigger,
    [TRIGGER_CHARACTER_TAKES_DAMAGE]: CharacterTakesDamageTrigger,
    [TRIGGER_CHARACTER_SCHEMES]: CharacterSchemesTrigger,
    [TRIGGER_CHARACTER_WOULD_BE_DEFEATED]: CharacterWouldBeDefeatedTrigger,
    [TRIGGER_HERO_DEFENDS_ATTACK]: HeroDefendsAttackTrigger,
    [TRIGGER_HERO_DEFENDED_ATTACK]: HeroDefendedAttackTrigger,
    [TRIGGER_CONDITION_GET_DEFENSE]: ConditionGetDefenseTrigger,
    [TRIGGER_CONDITION_GET_TRAITS]: ConditionGetTraitsTrigger,
    [TRIGGER_THIS_ATTACK]: ThisAttackTrigger,
    [TRIGGER_THIS_ACTIVATES]: ThisActivatesTrigger,
    [TRIGGER_THIS_COUNTERS_REMOVED]: ThisCountersRemovedTrigger,
    [TRIGGER_THIS_DEFEAT]: ThisDefeatTrigger,
    [TRIGGER_THIS_DEFEAT_MINION]: ThisDefeatMinionTrigger,
    [TRIGGER_THIS_ENGAGES]: ThisEngagesTrigger,
    [TRIGGER_THIS_FLIP]: ThisFlipTrigger,
    [TRIGGER_THIS_GET_THWART]: ThisGetThwartTrigger,
    [TRIGGER_THIS_GET_ATTACK]: ThisGetAttackTrigger,
    [TRIGGER_THIS_GET_SCHEME]: ThisGetSchemeTrigger,
    [TRIGGER_THIS_PLAY_CARD]: ThisPlayCardTrigger,
    [TRIGGER_THIS_SCHEME]: ThisSchemeTrigger,
    [TRIGGER_THIS_SPEND]: ThisSpendTrigger,
    [TRIGGER_THIS_END_PLAY_CARD]: ThisEndPlayCardTrigger,
    [TRIGGER_THIS_THWARTS]: ThisThwartsTrigger,
    [TRIGGER_VILLAIN_ATTACKS]: VillainAttacksTrigger,
    [TRIGGER_VILLAIN_ATTACKS_YOU]: VillainAttacksYouTrigger,
    [TRIGGER_VILLAIN_ACTIVATES]: VillainActivatesTrigger,
    [TRIGGER_VILLAIN_PHASE_START]: Trigger,
    [TRIGGER_VILLAIN_PHASE_STEP]: Trigger,
    [TRIGGER_VILLAIN_SCHEMES]: VillainSchemesTrigger,
    [TRIGGER_YOU_ATTACK]: YouAttackTrigger,
    [TRIGGER_YOU_DEAL_DAMAGE]: YouDealDamageTrigger,
    [TRIGGER_YOU_DEALT_EXCESS_DAMAGE]: YouDealtExcessDamageTrigger,
    [TRIGGER_YOU_WOULD_DEAL_EXCESS_DAMAGE]: YouAttackTrigger,
    [TRIGGER_YOU_BASIC_ATTACK]: YouBasicAttackTrigger,
    [TRIGGER_YOU_BASIC_DEFENSE]: YouBasicDefenseTrigger,
    [TRIGGER_YOU_ANY_ATTACK]: YouAnyAttackTrigger,
    [TRIGGER_ALLY_ATTACK]: Trigger,
    [TRIGGER_YOU_ALLY_ATTACK]: YouAllyAttackTrigger,
    [TRIGGER_YOU_ANY_THWART]: YouAnyThwartTrigger,
    [TRIGGER_YOU_BASIC_THWART]: YouBasicThwartTrigger,
    [TRIGGER_YOU_DEFEAT_MINION]: YouDefeatMinionTrigger,
    [TRIGGER_YOU_DEFEAT_SIDE_SCHEME]: YouDefeatSideSchemeTrigger,
    [TRIGGER_YOUR_HERO_ATTACK_DEFEAT_ENEMY]: YourHeroAttackDefeatEnemyTrigger,
    [TRIGGER_YOUR_HERO_GET_ATTACK]: YourHeroGetAttackTrigger,
    [TRIGGER_YOUR_HERO_GET_RETALIATE]: YourHeroGetRetaliateTrigger,
    [TRIGGER_YOUR_HERO_GET_DEFENSE]: YourHeroGetDefenseTrigger,
    [TRIGGER_GET_HAND_SIZE]: GetHandSizeTrigger,
    [TRIGGER_YOUR_HERO_GET_HIT_POINTS]: YourHeroGetHitPointsTrigger,
    [TRIGGER_YOUR_HERO_GET_THWART]: YourHeroGetThwartTrigger,
    [TRIGGER_YOUR_ALTEREGO_GET_RECOVERY]: YourAlteregoGetRecoveryTrigger,
    [TRIGGER_YOUR_PLAYER_GET_MAX_ALLIES]: YourPlayerGetMaxAlliesTrigger,
    [TRIGGER_YOUR_PLAYER_GET_MAX_RESTRICTED]: YourPlayerGetMaxRestrictedTrigger,
    [TRIGGER_YOUR_SUPERHERO_GET_TRAITS]: YourSuperheroGetTraitsTrigger,
    [TRIGGER_END_PLAY_CARD]: EndPlayCardTrigger,
    [TRIGGER_CARD_ENTER_PLAY]: CardEnterPlayTrigger,
    [TRIGGER_ENEMY_ATTACKS]: Trigger,
    [TRIGGER_ENEMY_ATTACKS_YOU]: EnemyAttacksYouTrigger,
    [TRIGGER_INSTANT]: InstantTrigger,
    [TRIGGER_MAIN_SCHEME_COMPLETED]: MainSchemeCompletedTrigger,
    [TRIGGER_MAIN_SCHEME_WOULD_COMPLETE]: MainSchemeWouldCompleteTrigger,
    [TRIGGER_PHASE_ENDS]: PhaseEndsTrigger,
    [TRIGGER_INITIAL_PLAYER_CHANGED]: Trigger,
    [TRIGGER_ROUND_ENDS]: RoundEndsTrigger,
    [TRIGGER_PLACE_DAMAGE]: Trigger,
    [TRIGGER_PLACE_THREAT]: PlaceThreatTrigger,
    [TRIGGER_REMOVE_DAMAGE]: Trigger,
    [TRIGGER_REMOVE_THREAT]: Trigger,
    [TRIGGER_MOVE_DAMAGE]: Trigger,
    [TRIGGER_MOVE_COUNTERS]: Trigger,
    [TRIGGER_MOVE_THREAT]: Trigger,
    [TRIGGER_WOULD_PLACE_THREAT]: WouldPlaceThreatTrigger,
    [TRIGGER_WOULD_ADD_ACCELERATION_TOKEN]: WouldAddAccelerationTokenTrigger,
    [TRIGGER_PLAY_CARD]: PlayCardTrigger,
    [TRIGGER_YOU_PLAY_CARD]: YouPlayCardTrigger,
    [TRIGGER_YOU_PLAY_CARD_COST]: YouPlayCardTrigger,
    [TRIGGER_YOU_END_PLAY_CARD]: YouEndPlayCardTrigger,
    [TRIGGER_YOUR_DECK_EMPTY]: YourDeckEmptyTrigger,
    [TRIGGER_PLAYER_DECK_CYCLED]: Trigger,
    [TRIGGER_PLAYER_CAN_THWART]: Trigger,
    [TRIGGER_PLAYER_CAN_READY]: Trigger,
    [TRIGGER_PLAYER_CAN_FLIP]: Trigger,
    [TRIGGER_PLAYER_CAN_PLAY]: Trigger,
    [TRIGGER_SUPERHERO_FLIPS]: Trigger,
    [TRIGGER_YOUR_SUPERHERO_FLIPS]: YourSuperheroFlipsTrigger,
    [TRIGGER_PLAYER_TURN_START]: PlayerTurnStartTrigger,
    [TRIGGER_PLAYER_TURN_END]: PlayerTurnEndTrigger,
    [TRIGGER_ENCOUNTER_REVEAL]: EncounterRevealTrigger,
    [TRIGGER_ENCOUNTER_ABILITY_RESOLVED]: EncounterAbilityResolvedTrigger,
    [TRIGGER_SURGE]: SurgeTrigger,
    [TRIGGER_TREACHERY_REVEAL]: TreacheryRevealTrigger,
    [TRIGGER_ENGAGE_HERO]: EngageHeroTrigger,
    [TRIGGER_ENGAGE_PLAYER]: EngagePlayerTrigger,
    [TRIGGER_FACEDOWN_CARD]: FacedownCardTrigger,
};
