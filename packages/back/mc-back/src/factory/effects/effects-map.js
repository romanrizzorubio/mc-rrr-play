import {
    EFFECT_ADD_ACCELERATION_TOKEN,
    EFFECT_ADD_TO_ADDITIONAL_ZONE,
    EFFECT_ADVANCE_MAIN_SCHEME_STAGE,
    EFFECT_ADD_SCENARIO_VILLAIN,
    EFFECT_START_SCENARIO_TRACK,
    EFFECT_START_SCENARIO_SPLIT,
    EFFECT_MERGE_SCENARIO_ZONE,
    EFFECT_REVEAL_FACEDOWN_UNDER,
    EFFECT_REMOVE_SCENARIO_MAIN_SCHEME,
    EFFECT_ADD_ADDITIONAL_COST,
    EFFECT_ADD_ADDITIONAL_DAMAGE,
    EFFECT_ATTACH,
    EFFECT_BLANK_TEXT,
    EFFECT_ADD_KEYWORD,
    EFFECT_ACTIVATE,
    EFFECT_CHANGE_ATTACK_TARGETS,
    EFFECT_ADD_TRAIT,
    EFFECT_ASSIGN_DAMAGE,
    EFFECT_ASSIGN_THREAT,
    EFFECT_CANCEL_ACTIVATION,
    EFFECT_CANCEL_CARD_EFFECTS,
    EFFECT_REPLACE_EFFECT,
    EFFECT_CANCEL_ATTACK,
    EFFECT_CANCEL_SCHEME,
    EFFECT_CANCEL_ENCOUNTER,
    EFFECT_CANCEL_BOOST_ABILITY,
    EFFECT_CANCEL_BOOST_ICONS,
    EFFECT_COUNT_BOOST_ICONS,
    EFFECT_COUNT_BOOST_ICONS_BATCH,
    EFFECT_CHAINED,
    EFFECT_CREATE_EXTRA_DECK,
    EFFECT_CANNOT,
    EFFECT_CANNOT_ATTACK,
    EFFECT_CANNOT_TARGET,
    EFFECT_CHOOSE_ABILITY,
    EFFECT_CHOOSE,
    EFFECT_CHOOSE_CARD_TYPE,
    EFFECT_CONFUSE,
    EFFECT_DEAL_BOOST,
    EFFECT_STORE_BOOST,
    EFFECT_DEAL_DAMAGE,
    EFFECT_DEAL_ENCOUNTER,
    EFFECT_DEFEAT,
    EFFECT_WIN_GAME,
    EFFECT_LOSE_GAME,
    EFFECT_DELAYED,
    EFFECT_DISCARD_CONDITION_HAND,
    EFFECT_DISCARD_DRAW,
    EFFECT_DISCARD_FROM_DECK,
    EFFECT_DISCARD_GAME,
    EFFECT_DISCARD_HAND,
    EFFECT_DISCARD_RANDOM,
    EFFECT_DISCARD_RESOURCES,
    EFFECT_DISCARD_REVEAL,
    EFFECT_DISCARD_UNTIL,
    EFFECT_DO_IF_CARD_GAME,
    EFFECT_DO_IF_TARGET,
    EFFECT_DO_IF,
    EFFECT_DO_IF_HAS_DAMAGE,
    EFFECT_DO_IF_HAS_PAID,
    EFFECT_DO_IF_HAS_TRAITS,
    EFFECT_DO_IF_TAKE_DAMAGE,
    EFFECT_DRAW_CARD,
    EFFECT_FOR_EACH,
    EFFECT_ENGAGE,
    EFFECT_ENEMY_ATTACK,
    EFFECT_ENEMY_SCHEME,
    EFFECT_EXHAUST,
    EFFECT_FACEDOWN,
    EFFECT_PUT_FACEDOWN_CARD_IN_PLAY,
    EFFECT_CONVERT_FACEDOWN_CARD,
    EFFECT_FILL_HAND,
    EFFECT_FLIP,
    EFFECT_GENERATE_RESOURCES_FROM_CARD,
    EFFECT_GENERATE_RESOURCES_FROM_CALC,
    EFFECT_SWITCH_FACEUP_CARD,
    EFFECT_GET_ENCOUNTER_CARD,
    EFFECT_GET_TOP_CARD,
    EFFECT_HEAL,
    EFFECT_INCLUDE_ASIDE_CARDS,
    EFFECT_LASTING,
    EFFECT_LOOK_AT_TOP_CARDS,
    EFFECT_MAY,
    EFFECT_MODIFY_ATTACK,
    EFFECT_MODIFY_EXCESS_DAMAGE,
    EFFECT_MODIFY_ACTIVATION,
    EFFECT_MODIFY_ATTACK_VALUE,
    EFFECT_MODIFY_RETALIATE_VALUE,
    EFFECT_MODIFY_BOOST_ICONS,
    EFFECT_MODIFY_ATTACK_CONSEQUENCIAL,
    EFFECT_MODIFY_COST,
    EFFECT_MODIFY_EFFECT_VALUE,
    EFFECT_MODIFY_DEFENSE_VALUE,
    EFFECT_MODIFY_HAND_SIZE,
    EFFECT_MODIFY_HIT_POINTS,
    EFFECT_MODIFY_MAX_ALLIES,
    EFFECT_MODIFY_MAX_RESTRICTED,
    EFFECT_MODIFY_RECOVERY_VALUE,
    EFFECT_MODIFY_SCHEME_VALUE,
    EFFECT_MODIFY_THWART_VALUE,
    EFFECT_MODIFY_TRAITS,
    EFFECT_MOVE_DAMAGE,
    EFFECT_MOVE_COUNTERS,
    EFFECT_MOVE_THREAT,
    EFFECT_MOVE_TO_DECK,
    EFFECT_MOVE_TO_HAND,
    EFFECT_SWAP_CARDS,
    EFFECT_PAY_PRINTED_COST,
    EFFECT_PLAY_CARD,
    EFFECT_PLACE_COUNTERS,
    EFFECT_PLACE_DAMAGE,
    EFFECT_REMOVE_DAMAGE,
    EFFECT_PLACE_THREAT,
    EFFECT_PREVENT_DEFEAT,
    EFFECT_PREVENT_CONSEQUENTIAL_DAMAGE,
    EFFECT_PREVENT_DAMAGE,
    EFFECT_PREVENT_PLACE_DAMAGE,
    EFFECT_PREVENT_PLACE_THREAT,
    EFFECT_PUT_PLAY,
    EFFECT_RANDOM_CARD,
    EFFECT_READY,
    EFFECT_REPEAT,
    EFFECT_REMOVE_CARD,
    EFFECT_REMOVE_COUNTER,
    EFFECT_REMOVE_STATUS,
    EFFECT_REMOVE_TRAIT,
    EFFECT_REMOVE_USE,
    EFFECT_RESOLVE_ABILITY,
    EFFECT_REMOVE_THREAT,
    EFFECT_REPLACE_STATUS,
    EFFECT_REQUIRE_DEFENDER,
    EFFECT_RESOLVE_SELECTED_SPECIAL_ABILITIES,
    EFFECT_RETURN_FACEDOWN,
    EFFECT_RETURN_HAND,
    EFFECT_RESOLVE_CARDS_IN_ORDER,
    EFFECT_REVEAL_ENCOUNTER,
    EFFECT_SEARCH_CARD_REVEAL,
    EFFECT_SEARCH_CARDS,
    EFFECT_SHOW_CARDS,
    EFFECT_SIMULTANEOUS,
    EFFECT_RESOLVE_SPECIAL_ABILITY,
    EFFECT_SELECT_DISCARD_CARD,
    EFFECT_SELECT_DISCARD_TO_FIND_CARD,
    EFFECT_SELECT_AND_ORDER_TOP_CARDS,
    EFFECT_SELECT_FROM_TOP_DECK,
    EFFECT_SET_LIFE,
    EFFECT_SET_CONTROLLER,
    EFFECT_SET_THWART_VALUE,
    EFFECT_SEVERAL_ATTACKS,
    EFFECT_SHUFFLE_DECK,
    EFFECT_SPEND,
    EFFECT_SPEND_X,
    EFFECT_STUN,
    EFFECT_SURGE,
    EFFECT_TAKE_DAMAGE,
    EFFECT_TUCK_UNDER,
    EFFECT_TOUGH,
} from 'mc-shared';

import {AddAccelerationTokenEffect} from '../../effects/add-acceleration-token-effect.js';
import {AddToAdditionalZoneEffect} from '../../effects/add-to-additional-zone-effect.js';
import {AdvanceMainSchemeStageEffect} from '../../effects/advance-main-scheme-stage-effect.js';
import {AddScenarioVillainEffect} from '../../effects/add-scenario-villain-effect.js';
import {StartScenarioTrackEffect} from '../../effects/start-scenario-track-effect.js';
import {StartScenarioSplitEffect} from '../../effects/start-scenario-split-effect.js';
import {MergeScenarioZoneEffect} from '../../effects/merge-scenario-zone-effect.js';
import {
    RevealFacedownUnderEffect
} from '../../effects/reveal-facedown-under-effect.js';
import {
    RemoveScenarioMainSchemeEffect
} from '../../effects/remove-scenario-main-scheme-effect.js';
import {AddAdditionalCostEffect} from '../../effects/add-additional-cost-effect.js';
import {BlankTextEffect} from '../../effects/blank-text-effect.js';
import {AddKeywordEffect} from '../../effects/add-keyword-effect.js';
import {ActivateEffect} from '../../effects/activate-effect.js';
import {ChangeAttackTargetsEffect} from '../../effects/change-attack-targets-effect.js';
import {AddTraitEffect} from '../../effects/add-trait-effect.js';
import {AttachEffect} from '../../effects/attach-effect.js';
import {AssignDamageEffect} from '../../effects/assign-damage-effect.js';
import {AddAdditionalDamageEffect} from '../../effects/add-additional-damage-effect.js';
import {AssignThreatEffect} from '../../effects/assign-threat-effect.js';
import {CancelActivationEffect} from '../../effects/cancel-activation-effect.js';
import {CancelCardEffectsEffect} from '../../effects/cancel-card-effects-effect.js';
import {ReplaceEffect} from '../../effects/replace-effect.js';
import {CancelEncounterEffect} from '../../effects/cancel-encounter-effect.js';
import {CancelBoostAbilityEffect} from '../../effects/cancel-boost-ability-effect.js';
import {CancelBoostIconsEffect} from '../../effects/cancel-boost-icons-effect.js';
import {CountBoostIconsEffect} from '../../effects/count-boost-icons-effect.js';
import {
    CountBoostIconsBatchEffect,
} from '../../effects/count-boost-icons-batch-effect.js';
import {CreateExtraDeckEffect} from '../../effects/create-extra-deck-effect.js';
import {ChainedEffect} from '../../effects/chained-effect.js';
import {CannotEffect} from '../../effects/cannot-effect.js';
import {CannotAttackEffect} from '../../effects/cannot-attack-effect.js';
import {CannotTargetEffect} from '../../effects/cannot-target-effect.js';
import {ChooseAbilityEffect} from '../../effects/choose-ability-effect.js';
import {ChooseCardTypeEffect} from '../../effects/choose-card-type-effect.js';
import {ChooseEffect} from '../../effects/choose-effect.js';
import {ConfuseEffect} from '../../effects/confuse-effect.js';
import {DealBoostEffect} from '../../effects/deal-boost-effect.js';
import {StoreBoostEffect} from '../../effects/store-boost-effect.js';
import {DealDamageEffect} from '../../effects/deal-damage-effect.js';
import {DealEncounterEffect} from '../../effects/deal-encounter-effect.js';
import {DefeatEffect} from '../../effects/defeat-effect.js';
import {WinGameEffect} from '../../effects/win-game-effect.js';
import {LoseGameEffect} from '../../effects/lose-game-effect.js';
import {DelayedEffect} from '../../effects/delayed-effect.js';
import {DiscardConditionHandEffect} from '../../effects/discard-condition-hand-effect.js';
import {DiscardDrawEffect} from '../../effects/discard-draw-effect.js';
import {DiscardFromDeckEffect} from '../../effects/discard-from-deck-effect.js';
import {DiscardFromGameEffect} from '../../effects/discard-from-game-effect.js';
import {DiscardFromHandEffect} from '../../effects/discard-from-hand-effect.js';
import {DiscardRandomEffect} from '../../effects/discard-random-effect.js';
import {DiscardResourcesEffect} from '../../effects/discard-resources-effect.js';
import {DiscardRevealEffect} from '../../effects/discard-reveal-effect.js';
import {DiscardUntilEffect} from '../../effects/discard-until-effect.js';
import {DoIfCardGameEffect} from '../../effects/do-if-card-game-effect.js';
import {DoIfTargetEffect} from '../../effects/do-if-target-effect.js';
import {DoIfEffect} from '../../effects/do-if-effect.js';
import {DoIfHasDamageEffect} from '../../effects/do-if-has-damage-effect.js';
import {DoIfHasPaidEffect} from '../../effects/do-if-has-paid-effect.js';
import {DoIfHasTraitsEffect} from '../../effects/do-if-has-traits-effect.js';
import {DoIfTakeCharacterDamageEffect} from '../../effects/do-if-take-character-damage-effect.js';
import {DrawEffect} from '../../effects/draw-effect.js';
import {ForEachEffect} from '../../effects/for-each-effect.js';
import {RepeatEffect} from '../../effects/repeat-effect.js';
import {EngageEffect} from '../../effects/engage-effect.js';
import {EnemyAttackEffect} from '../../effects/enemy-attack-effect.js';
import {EnemySchemeEffect} from '../../effects/enemy-scheme-effect.js';
import {ExhaustEffect} from '../../effects/exhaust-effect.js';
import {FaceDownEffect} from '../../effects/facedown-effect.js';
import {PutFacedownCardInPlayEffect} from '../../effects/put-facedown-card-in-play-effect.js';
import {ConvertFacedownCardEffect} from '../../effects/convert-facedown-card-effect.js';
import {FillHandEffect} from '../../effects/fill-hand-effect.js';
import {FlipEffect} from '../../effects/flip-effect.js';
import {GenerateResourcesFromCardEffect} from '../../effects/generate-resources-from-card-effect.js';
import {GenerateResourcesFromCalcEffect} from '../../effects/generate-resources-from-calc-effect.js';
import {SwitchFaceupCardEffect} from '../../effects/switch-faceup-card-effect.js';
import {GetEncounterCardEffect} from '../../effects/get-encounter-card-effect.js';
import {GetTopCardEffect} from '../../effects/get-top-card-effect.js';
import {HealEffect} from '../../effects/heal-effect.js';
import {IncludeAsideCardsEffect} from '../../effects/include-aside-cards-effect.js';
import {LastingEffect} from '../../effects/lasting-effect.js';
import {LookAtTopCardsEffect} from '../../effects/look-at-top-cards-effect.js';
import {ShowCardsEffect} from '../../effects/show-cards-effect.js';
import {MayEffect} from '../../effects/may-effect.js';
import {ModifyAttackEffect} from '../../effects/modify-attack-effect.js';
import {ModifyExcessDamageEffect} from '../../effects/modify-excess-damage-effect.js';
import {ModifyActivationEffect} from '../../effects/modify-activation-effect.js';
import {ModifyAttackValueEffect} from '../../effects/modify-attack-value-effect.js';
import {
    ModifyRetaliateValueEffect
} from '../../effects/modify-retaliate-value-effect.js';
import {ModifyBoostIconsEffect} from '../../effects/modify-boost-icons-effect.js';
import {
    ModifyattackConsequentialEffect
} from '../../effects/modify-attack-consequencial-effect.js';
import {ModifyCostEffect} from '../../effects/modify-cost-effect.js';
import {ModifyEffectValueEffect} from '../../effects/modify-effect-value-effect.js';
import {ModifyDefenseValueEffect} from '../../effects/modify-defense-value-effect.js';
import {ModifyHandSizeEffect} from '../../effects/modify-hand-size-effect.js';
import {ModifyHitPointsEffect} from '../../effects/modify-hit-points-effect.js';
import {ModifyMaxAlliesEffect} from '../../effects/modify-max-allies-effect.js';
import {ModifyMaxRestrictedEffect} from '../../effects/modify-max-restricted-effect.js';
import {ModifyRecoveryEffect} from '../../effects/modify-recovery-effect.js';
import {ModifySchemeValueEffect} from '../../effects/modify-scheme-value-effect.js';
import {ModifyThwartValueEffect} from '../../effects/modify-thwart-value-effect.js';
import {SetThwartValueEffect} from '../../effects/set-thwart-value-effect.js';
import {ModifyTraitsEffect} from '../../effects/modify-traits-effect.js';
import {MoveDamageEffect} from '../../effects/move-damage-effect.js';
import {MoveCountersEffect} from '../../effects/move-counters-effect.js';
import {MoveThreatEffect} from '../../effects/move-threat-effect.js';
import {MoveToDeckEffect} from '../../effects/move-to-deck-effect.js';
import {MoveToHandEffect} from '../../effects/move-to-hand-effect.js';
import {SwapCardsEffect} from '../../effects/swap-cards-effect.js';
import {PayPrintedCostEffect} from '../../effects/pay-printed-cost-effect.js';
import {PlayCardActionEffect} from '../../effects/play-card-action-effect.js';
import {PlaceCountersEffect} from '../../effects/place-counters-effect.js';
import {PlaceDamageEffect} from '../../effects/place-damage-effect.js';
import {PlaceThreatEffect} from '../../effects/place-threat-effect.js';
import {PreventDefeatEffect} from '../../effects/prevent-defeat-effect.js';
import {
    PreventConsequentialDamageEffect,
} from '../../effects/prevent-consequential-damage-effect.js';
import {PreventDamageEffect} from '../../effects/prevent-damage-effect.js';
import {PreventPlaceDamageEffect} from '../../effects/prevent-place-damage-effect.js';
import {PreventPlaceThreatEffect} from '../../effects/prevent-place-threat-effect.js';
import {PutPlayEffect} from '../../effects/put-play-effect.js';
import {RandomCardEffect} from '../../effects/random-card-effect.js';
import {ReadyEffect} from '../../effects/ready-effect.js';
import {RemoveCardEffect} from '../../effects/remove-card-effect.js';
import {RemoveCountersEffect} from '../../effects/remove-counters-effect.js';
import {RemoveDamageEffect} from '../../effects/remove-damage-effect.js';
import {RemoveStatusEffect} from '../../effects/remove-status-effect.js';
import {RemoveTraitEffect} from '../../effects/remove-trait-effect.js';
import {RemoveThreatEffect} from '../../effects/remove-threat-effect.js';
import {RequireDefenderEffect} from '../../effects/require-defender-effect.js';
import {ResolveSelectedSpecialAbilitiesEffect} from '../../effects/resolve-selected-special-abilities-effect.js';
import {ResolveAbilityEffect} from '../../effects/resolve-ability-effect.js';
import {ReturnFaceDownEffect} from '../../effects/return-facedown-effect.js';
import {ReturnHandEffect} from '../../effects/return-hand-effect.js';
import {ResolveCardsInOrderEffect} from '../../effects/resolve-cards-in-order-effect.js';
import {TuckUnderEffect} from '../../effects/tuck-under-effect.js';
import {RevealEncounterEffect} from '../../effects/reveal-encounter-effect.js';
import {SearchCardAndRevealEffect} from '../../effects/search-card-reveal-effect.js';
import {SearchCardsEffect} from '../../effects/search-cards-effect.js';
import {SetLifeEffect} from '../../effects/set-life-effect.js';
import {SetControllerEffect} from '../../effects/set-controller-effect.js';
import {SimultaneousEffect} from '../../effects/simultaneous-effect.js';
import {ResolveSpecialAbilityEffect} from '../../effects/resolve-special-ability-effect.js';
import {SelectDiscardCardEffect} from '../../effects/select-discard-card-effect.js';
import {SelectAndOrderTopCardsEffect} from '../../effects/select-and-order-top-cards-effect.js';
import {SelectFromTopDeckEffect} from '../../effects/select-from-top-deck-effect.js';
import {SeveralAttacksEffect} from '../../effects/several-attacks-effect.js';
import {ShuffleDeckEffect} from '../../effects/shuffle-deck-effect.js';
import {SpendEffect} from '../../effects/spend-effect.js';
import {SpendXEffect} from '../../effects/spend-x-effect.js';
import {StunEffect} from '../../effects/stun-effect.js';
import {SurgeEffect} from '../../effects/surge-effect.js';
import {TakeDamageEffect} from '../../effects/take-damage-effect.js';
import {ToughEffect} from '../../effects/tough-effect.js';
import {SelectDiscardToFindCardEffect} from '../../effects/select-discard-to-find-card-effect.js';
import {ReplaceStatusEffect} from '../../effects/replace-status-effect.js';

export const EFFECT_MAP = {
    [EFFECT_ADD_ACCELERATION_TOKEN]: AddAccelerationTokenEffect,
    [EFFECT_ADD_TO_ADDITIONAL_ZONE]: AddToAdditionalZoneEffect,
    [EFFECT_ADVANCE_MAIN_SCHEME_STAGE]: AdvanceMainSchemeStageEffect,
    [EFFECT_ADD_SCENARIO_VILLAIN]: AddScenarioVillainEffect,
    [EFFECT_START_SCENARIO_TRACK]: StartScenarioTrackEffect,
    [EFFECT_START_SCENARIO_SPLIT]: StartScenarioSplitEffect,
    [EFFECT_MERGE_SCENARIO_ZONE]: MergeScenarioZoneEffect,
    [EFFECT_REVEAL_FACEDOWN_UNDER]: RevealFacedownUnderEffect,
    [EFFECT_REMOVE_SCENARIO_MAIN_SCHEME]: RemoveScenarioMainSchemeEffect,
    [EFFECT_ADD_ADDITIONAL_COST]: AddAdditionalCostEffect,
    [EFFECT_ACTIVATE]: ActivateEffect,
    [EFFECT_BLANK_TEXT]: BlankTextEffect,
    [EFFECT_ADD_KEYWORD]: AddKeywordEffect,
    [EFFECT_CHANGE_ATTACK_TARGETS]: ChangeAttackTargetsEffect,
    [EFFECT_ADD_TRAIT]: AddTraitEffect,
    [EFFECT_ATTACH]: AttachEffect,
    [EFFECT_ADD_ADDITIONAL_DAMAGE]: AddAdditionalDamageEffect,
    [EFFECT_ASSIGN_DAMAGE]: AssignDamageEffect,
    [EFFECT_ASSIGN_THREAT]: AssignThreatEffect,
    [EFFECT_PREVENT_DAMAGE]: PreventDamageEffect,
    [EFFECT_PREVENT_PLACE_DAMAGE]: PreventPlaceDamageEffect,
    [EFFECT_PREVENT_PLACE_THREAT]: PreventPlaceThreatEffect,
    [EFFECT_CANCEL_ACTIVATION]: CancelActivationEffect,
    [EFFECT_CANCEL_CARD_EFFECTS]: CancelCardEffectsEffect,
    [EFFECT_REPLACE_EFFECT]: ReplaceEffect,
    [EFFECT_CANCEL_ATTACK]: CancelActivationEffect,
    [EFFECT_CANCEL_SCHEME]: CancelActivationEffect,
    [EFFECT_CANCEL_ENCOUNTER]: CancelEncounterEffect,
    [EFFECT_CANCEL_BOOST_ABILITY]: CancelBoostAbilityEffect,
    [EFFECT_CANCEL_BOOST_ICONS]: CancelBoostIconsEffect,
    [EFFECT_COUNT_BOOST_ICONS]: CountBoostIconsEffect,
    [EFFECT_COUNT_BOOST_ICONS_BATCH]: CountBoostIconsBatchEffect,
    [EFFECT_CHAINED]: ChainedEffect,
    [EFFECT_CREATE_EXTRA_DECK]: CreateExtraDeckEffect,
    [EFFECT_CANNOT]: CannotEffect,
    [EFFECT_CANNOT_ATTACK]: CannotAttackEffect,
    [EFFECT_CANNOT_TARGET]: CannotTargetEffect,
    [EFFECT_SIMULTANEOUS]: SimultaneousEffect,
    [EFFECT_CHOOSE]: ChooseEffect,
    [EFFECT_CHOOSE_CARD_TYPE]: ChooseCardTypeEffect,
    [EFFECT_CHOOSE_ABILITY]: ChooseAbilityEffect,
    [EFFECT_CONFUSE]: ConfuseEffect,
    [EFFECT_DEAL_BOOST]: DealBoostEffect,
    [EFFECT_STORE_BOOST]: StoreBoostEffect,
    [EFFECT_DEAL_DAMAGE]: DealDamageEffect,
    [EFFECT_DEAL_ENCOUNTER]: DealEncounterEffect,
    [EFFECT_DEFEAT]: DefeatEffect,
    [EFFECT_WIN_GAME]: WinGameEffect,
    [EFFECT_LOSE_GAME]: LoseGameEffect,
    [EFFECT_DISCARD_FROM_DECK]: DiscardFromDeckEffect,
    [EFFECT_DISCARD_DRAW]: DiscardDrawEffect,
    [EFFECT_DISCARD_GAME]: DiscardFromGameEffect,
    [EFFECT_DISCARD_HAND]: DiscardFromHandEffect,
    [EFFECT_DISCARD_CONDITION_HAND]: DiscardConditionHandEffect,
    [EFFECT_DISCARD_RANDOM]: DiscardRandomEffect,
    [EFFECT_DISCARD_RESOURCES]: DiscardResourcesEffect,
    [EFFECT_DISCARD_REVEAL]: DiscardRevealEffect,
    [EFFECT_DISCARD_UNTIL]: DiscardUntilEffect,
    [EFFECT_DO_IF]: DoIfEffect,
    [EFFECT_DO_IF_CARD_GAME]: DoIfCardGameEffect,
    [EFFECT_DO_IF_TARGET]: DoIfTargetEffect,
    [EFFECT_DO_IF_HAS_DAMAGE]: DoIfHasDamageEffect,
    [EFFECT_DO_IF_HAS_PAID]: DoIfHasPaidEffect,
    [EFFECT_DO_IF_HAS_TRAITS]: DoIfHasTraitsEffect,
    [EFFECT_DO_IF_TAKE_DAMAGE]: DoIfTakeCharacterDamageEffect,
    [EFFECT_DRAW_CARD]: DrawEffect,
    [EFFECT_FOR_EACH]: ForEachEffect,
    [EFFECT_REPEAT]: RepeatEffect,
    [EFFECT_ENGAGE]: EngageEffect,
    [EFFECT_ENEMY_ATTACK]: EnemyAttackEffect,
    [EFFECT_EXHAUST]: ExhaustEffect,
    [EFFECT_FACEDOWN]: FaceDownEffect,
    [EFFECT_PUT_FACEDOWN_CARD_IN_PLAY]: PutFacedownCardInPlayEffect,
    [EFFECT_CONVERT_FACEDOWN_CARD]: ConvertFacedownCardEffect,
    [EFFECT_FLIP]: FlipEffect,
    [EFFECT_SWITCH_FACEUP_CARD]: SwitchFaceupCardEffect,
    [EFFECT_GET_ENCOUNTER_CARD]: GetEncounterCardEffect,
    [EFFECT_GET_TOP_CARD]: GetTopCardEffect,
    [EFFECT_HEAL]: HealEffect,
    [EFFECT_INCLUDE_ASIDE_CARDS]: IncludeAsideCardsEffect,
    [EFFECT_DELAYED]: DelayedEffect,
    [EFFECT_LASTING]: LastingEffect,
    [EFFECT_LOOK_AT_TOP_CARDS]: LookAtTopCardsEffect,
    [EFFECT_SHOW_CARDS]: ShowCardsEffect,
    [EFFECT_MAY]: MayEffect,
    [EFFECT_MODIFY_ATTACK]: ModifyAttackEffect,
    [EFFECT_MODIFY_EXCESS_DAMAGE]: ModifyExcessDamageEffect,
    [EFFECT_MODIFY_ACTIVATION]: ModifyActivationEffect,
    [EFFECT_MODIFY_ATTACK_VALUE]: ModifyAttackValueEffect,
    [EFFECT_MODIFY_RETALIATE_VALUE]: ModifyRetaliateValueEffect,
    [EFFECT_MODIFY_BOOST_ICONS]: ModifyBoostIconsEffect,
    [EFFECT_MODIFY_ATTACK_CONSEQUENCIAL]: ModifyattackConsequentialEffect,
    [EFFECT_MODIFY_MAX_ALLIES]: ModifyMaxAlliesEffect,
    [EFFECT_MODIFY_MAX_RESTRICTED]: ModifyMaxRestrictedEffect,
    [EFFECT_MODIFY_RECOVERY_VALUE]: ModifyRecoveryEffect,
    [EFFECT_MODIFY_SCHEME_VALUE]: ModifySchemeValueEffect,
    [EFFECT_MODIFY_COST]: ModifyCostEffect,
    [EFFECT_MODIFY_EFFECT_VALUE]: ModifyEffectValueEffect,
    [EFFECT_MODIFY_DEFENSE_VALUE]: ModifyDefenseValueEffect,
    [EFFECT_MODIFY_HAND_SIZE]: ModifyHandSizeEffect,
    [EFFECT_MODIFY_THWART_VALUE]: ModifyThwartValueEffect,
    [EFFECT_SET_THWART_VALUE]: SetThwartValueEffect,
    [EFFECT_MODIFY_HIT_POINTS]: ModifyHitPointsEffect,
    [EFFECT_MODIFY_TRAITS]: ModifyTraitsEffect,
    [EFFECT_MOVE_DAMAGE]: MoveDamageEffect,
    [EFFECT_MOVE_COUNTERS]: MoveCountersEffect,
    [EFFECT_MOVE_THREAT]: MoveThreatEffect,
    [EFFECT_PLACE_COUNTERS]: PlaceCountersEffect,
    [EFFECT_PLACE_DAMAGE]: PlaceDamageEffect,
    [EFFECT_REMOVE_DAMAGE]: RemoveDamageEffect,
    [EFFECT_PLACE_THREAT]: PlaceThreatEffect,
    [EFFECT_PREVENT_DEFEAT]: PreventDefeatEffect,
    [EFFECT_PREVENT_CONSEQUENTIAL_DAMAGE]: PreventConsequentialDamageEffect,
    [EFFECT_RANDOM_CARD]: RandomCardEffect,
    [EFFECT_READY]: ReadyEffect,
    [EFFECT_RESOLVE_SPECIAL_ABILITY]: ResolveSpecialAbilityEffect,
    [EFFECT_RESOLVE_ABILITY]: ResolveAbilityEffect,
    [EFFECT_RESOLVE_SELECTED_SPECIAL_ABILITIES]: ResolveSelectedSpecialAbilitiesEffect,
    [EFFECT_RESOLVE_CARDS_IN_ORDER]: ResolveCardsInOrderEffect,
    [EFFECT_REMOVE_CARD]: RemoveCardEffect,
    [EFFECT_RETURN_HAND]: ReturnHandEffect,
    [EFFECT_REVEAL_ENCOUNTER]: RevealEncounterEffect,
    [EFFECT_REMOVE_THREAT]: RemoveThreatEffect,
    [EFFECT_REQUIRE_DEFENDER]: RequireDefenderEffect,
    [EFFECT_REMOVE_COUNTER]: RemoveCountersEffect,
    [EFFECT_REMOVE_STATUS]: RemoveStatusEffect,
    [EFFECT_REMOVE_TRAIT]: RemoveTraitEffect,
    [EFFECT_REMOVE_USE]: RemoveCountersEffect,
    [EFFECT_REPLACE_STATUS]: ReplaceStatusEffect,
    [EFFECT_RETURN_FACEDOWN]: ReturnFaceDownEffect,
    [EFFECT_ENEMY_SCHEME]: EnemySchemeEffect,
    [EFFECT_PUT_PLAY]: PutPlayEffect,
    [EFFECT_SEARCH_CARDS]: SearchCardsEffect,
    [EFFECT_SET_LIFE]: SetLifeEffect,
    [EFFECT_SET_CONTROLLER]: SetControllerEffect,
    [EFFECT_SHUFFLE_DECK]: ShuffleDeckEffect,
    [EFFECT_MOVE_TO_HAND]: MoveToHandEffect,
    [EFFECT_MOVE_TO_DECK]: MoveToDeckEffect,
    [EFFECT_SWAP_CARDS]: SwapCardsEffect,
    [EFFECT_PAY_PRINTED_COST]: PayPrintedCostEffect,
    [EFFECT_PLAY_CARD]: PlayCardActionEffect,
    [EFFECT_FILL_HAND]: FillHandEffect,
    [EFFECT_GENERATE_RESOURCES_FROM_CARD]: GenerateResourcesFromCardEffect,
    [EFFECT_GENERATE_RESOURCES_FROM_CALC]: GenerateResourcesFromCalcEffect,
    [EFFECT_SEARCH_CARD_REVEAL]: SearchCardAndRevealEffect,
    [EFFECT_SELECT_DISCARD_CARD]: SelectDiscardCardEffect,
    [EFFECT_SELECT_DISCARD_TO_FIND_CARD]: SelectDiscardToFindCardEffect,
    [EFFECT_SELECT_AND_ORDER_TOP_CARDS]: SelectAndOrderTopCardsEffect,
    [EFFECT_SELECT_FROM_TOP_DECK]: SelectFromTopDeckEffect,
    [EFFECT_SEVERAL_ATTACKS]: SeveralAttacksEffect,
    [EFFECT_SPEND]: SpendEffect,
    [EFFECT_SPEND_X]: SpendXEffect,
    [EFFECT_SURGE]: SurgeEffect,
    [EFFECT_STUN]: StunEffect,
    [EFFECT_TAKE_DAMAGE]: TakeDamageEffect,
    [EFFECT_TUCK_UNDER]: TuckUnderEffect,
    [EFFECT_TOUGH]: ToughEffect,
};
