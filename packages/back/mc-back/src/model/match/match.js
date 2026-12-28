import {EVENTS, REFRESH_EVENTS} from 'mc-endpoints';
import {
    DIALOG_LIST,
    PHASE_PLAYERS,
    PRIORITY_CONSTANT,
    TRIGGER_INITIAL_PLAYER_CHANGED,
} from 'mc-shared';
import {PlayMatchEffect} from '../../effects/play-match-effect.js';
import {Engine} from '../../engine/engine.js';
import {checkCondition, path} from '../../engine/utils.js';
import {cardsShareUniqueIdentity} from '../../utils/unique-card-utils.js';

import {Player} from './player.js';
import {PutPlayEffect} from '../../effects/put-play-effect.js';

export class Match extends Engine {
    constructor({
        mc,
        name,
        id = name,
        lobbyId,
        creatorUserId,
        autoSave = true,
    }) {
        super(arguments[0]);

        this.mc = mc;
        this.name = name;
        this.id = id;
        this.lobbyId = lobbyId;
        this.creatorUserId = creatorUserId;
        this.autoSave = autoSave;
        this.actionRequest = null;
        this.expert = false;
        this.creationConfig = {
            players: [],
            scenario: null,
            expert: false,
            autoSave,
        };

        this.villains = [];
        this.players = [];
        this.removedCards = [];
        this.victoryDisplay = [];
        this.scenario = null;
        this.playing = false;
        this.gameOverReason = null;
        this.initialized = false;
        this.initializing = false;
        this.phase = null;
        this.turnIndex = 0;
        this.turnStartProcessed = false;
        this.endPlayerIndex = 0;
        this.villainPhaseStep = 0;
        this.facedownMinionSequence = 0;
        this.skipDiscardOrderDialog = false;
        this.skipBoostDealtNotification = false;
        this.skipSurgeNotification = false;
        this.suppressedInformationalDialogIds = [];
        this.chatMessages = [];
        this.activePerilResolutions = [];
        this.playersWhoRevealedTreacheryThisVillainPhase = new Set();

        this.lasting = [];
        this.limits = {};
        this.triggerCards = {};
        this.copyIndexesByCardId = new Map();
    }
    get accelerationIcons() {
        let count = this.scenario.accelerationIcons;

        this.players.forEach(player => {
            count += player.accelerationIcons;
        });

        return count;
    }
    get accelerationPlus() {
        return this.accelerationIcons + this.accelerationTokens;
    }
    get accelerationTokens() {
        let count = this.scenario.accelerationTokens;

        this.players.forEach(player => {
            count += player.accelerationTokens;
        });

        return count;
    }
    get amplificationIcons() {
        let count = this.scenario.amplificationIcons;

        this.players.forEach(player => {
            count += player.amplificationIcons;
        });

        return count;
    }
    get characters() {
        return this.enemies.concat(this.friends);
    }
    get enemies() {
        const villains = this.scenario?.sharedScenarioTracks ?
            this.scenario.zones.map(zone => zone.currentVillain) :
            [this.scenario?.villain];

        return [...new Set([...this.minions, ...villains].filter(Boolean))];
    }
    get friends() {
        let friends = [];

        this.players.forEach(player => {
            friends = friends.concat(player.friends);
        });

        return friends;
    }
    get hasCrisis() {
        return this.scenario.hasCrisis ||
            this.players.some(player => player.hasCrisis);
    }
    get hasEncounters() {
        return this.players.some(player => player.encounters.length);
    }
    get hazardIcons() {
        let count = this.scenario.hazardIcons;

        this.players.forEach(player => {
            count += player.hazardIcons;
        });

        return count;
    }
    get heroes() {
        return this.players.filter(player => player.isHero);
    }
    get heroesAndAllies() {
        return this.players.reduce((ret, player) => {
            if (player.isHero) {
                ret.push(player.superhero);
            }

            return ret.concat(player.allies);
        }, []);
    }
    get initialPlayer() {
        return this.players.find(player => player.initial);
    }
    get isResolvingPeril() {
        return this.activePerilResolutions.length > 0;
    }
    get chatEnabled() {
        return !this.isResolvingPeril &&
            new Set(this.players.map(player => player.userId).filter(Boolean)).size > 1;
    }
    get inPlayCards() {
        const cards = [];
        const seen = new Set();
        const addCard = card => {
            if (!card || seen.has(card)) {
                return;
            }

            seen.add(card);
            cards.push(card);
            card.attached?.forEach(addCard);
        };

        addCard(this.scenario?.villain);
        addCard(this.mainScheme);
        (this.scenario?.zones ?? [this.scenario?.gameZone])
            .filter(Boolean)
            .forEach(zone => zone.inPlayCards.forEach(addCard));
        this.players.forEach(player => {
            addCard(player.superhero);
            (player.gameZone?.inPlayCards ?? []).forEach(addCard);
            (player.minions ?? []).forEach(addCard);
        });

        return cards;
    }
    get mainScheme() {
        return path(this, 'scenario.mainScheme');
    }
    getScenarioZone(player) {
        return this.scenario?.getZoneForPlayer?.(player) ??
            player?.scenarioZone ??
            this.scenario?.gameZone;
    }
    getScenarioZoneForCard(card) {
        return card?.scenarioZone ??
            card?.controller?.scenarioZone ??
            card?.owner?.scenarioZone ??
            card?.engaged?.scenarioZone ??
            card?.attachedTo?.scenarioZone ??
            card?.parent?.scenarioZone;
    }
    isScenarioZoneAbilityAllowed(ability, params = {}) {
        const trigger = ability?.trigger;
        const initialPlayerChanged = Array.isArray(trigger) ?
            trigger.includes(TRIGGER_INITIAL_PLAYER_CHANGED) :
            trigger === TRIGGER_INITIAL_PLAYER_CHANGED;

        if (!this.scenario?.separatePlayAreas ||
            ability?.globalScope ||
            initialPlayerChanged) {
            return true;
        }

        const sourceZone = this.getScenarioZoneForCard(ability?.card);
        if (!sourceZone ||
            (sourceZone === this.scenario.gameZone &&
                sourceZone.players?.length === 0)) {
            return true;
        }

        const eventPlayer = params.player ??
            params.effect?.player ??
            params.effect?.enemy?.owner;
        const eventZone = eventPlayer?.scenarioZone ??
            params.card?.scenarioZone ??
            params.effect?.selectedTarget?.scenarioZone ??
            params.effect?.enemy?.scenarioZone;

        return !eventZone || sourceZone === eventZone;
    }
    getMainSchemeFor(player) {
        if (this.scenario?.sharedScenarioTracks) {
            return this.scenario.mainScheme;
        }

        const zone = this.getScenarioZone(player);
        return zone?.currentScheme?.currentSide ??
            zone?.mainScheme?.currentSide ??
            zone?.mainScheme ??
            this.scenario?.mainScheme?.currentSide ??
            this.scenario?.mainScheme ??
            this.scenario?.schemes?.find(scheme => scheme.isMainScheme);
    }
    getVillainFor(player) {
        if (this.scenario?.sharedScenarioTracks) {
            return this.scenario.villain;
        }

        const zone = this.getScenarioZone(player);
        const villain = zone?.currentVillain ?? zone?.villain;
        if (villain || this.scenario?.separatePlayAreas) {
            return villain;
        }

        return this.scenario?.villain;
    }
    getSchemesFor(player) {
        if (this.scenario?.sharedScenarioTracks) {
            return this.scenario.schemes;
        }

        const zone = this.getScenarioZone(player);
        if (Array.isArray(zone?.schemes)) {
            return zone.schemes;
        }

        return zone && this.scenario?.separatePlayAreas ?
            [] :
            this.scenario?.schemes ?? [];
    }
    getSideSchemesFor(player) {
        if (this.scenario?.sharedScenarioTracks) {
            return this.scenario.sideSchemes;
        }

        const zone = this.getScenarioZone(player);
        if (Array.isArray(zone?.sideSchemes)) {
            return zone.sideSchemes;
        }
        if (zone?.cards) {
            return zone.cards.filter(card => card.isSideScheme);
        }

        return zone && this.scenario?.separatePlayAreas ?
            [] :
            this.scenario?.sideSchemes ?? [];
    }
    getPlayersFor(player) {
        if (!player) {
            return this.players;
        }

        const zone = this.getScenarioZone(player);
        return zone?.players?.length ?
            zone.players :
            this.scenario?.separatePlayAreas ?
                [player] :
                this.players;
    }
    getMinionsFor(player) {
        const engagedMinions = this.getPlayersFor(player).flatMap(zonePlayer =>
            zonePlayer.minions ?? []);
        const scenarioZones = this.scenario?.sharedScenarioTracks ?
            this.scenario.zones :
            [this.getScenarioZone(player)].filter(Boolean);
        const scenarioMinions = scenarioZones.flatMap(zone =>
            (zone.inPlayCards ?? []).filter(card => card.isMinion));

        return [...new Set([...engagedMinions, ...scenarioMinions])];
    }
    getEnemiesFor(player) {
        if (this.scenario?.sharedScenarioTracks) {
            return [...new Set([
                ...this.getMinionsFor(player),
                ...this.scenario.zones.map(zone => zone.currentVillain),
            ])].filter(Boolean);
        }

        if (!this.scenario?.separatePlayAreas) {
            return [...new Set([
                ...this.enemies,
                ...this.getMinionsFor(player),
            ])].filter(Boolean);
        }

        return [
            ...this.getMinionsFor(player),
            this.getVillainFor(player),
        ].filter(Boolean);
    }
    getFriendsFor(player) {
        return this.getPlayersFor(player).flatMap(zonePlayer =>
            zonePlayer.friends ?? []);
    }
    getCharactersFor(player) {
        return this.getEnemiesFor(player).concat(this.getFriendsFor(player));
    }
    getInPlayCardsFor(player) {
        if (!player) {
            return this.inPlayCards;
        }
        if (this.scenario?.sharedScenarioTracks) {
            return this.inPlayCards;
        }

        const zone = this.getScenarioZone(player);
        const cards = [
            ...(zone?.inPlayCards ?? []),
            ...this.getPlayersFor(player).flatMap(zonePlayer => [
                zonePlayer.superhero,
                ...(zonePlayer.gameZone?.inPlayCards ?? []),
                ...(zonePlayer.minions ?? []),
            ]),
        ];

        return [...new Set(cards.filter(Boolean))];
    }
    getHazardIconsFor() {
        return this.hazardIcons;
    }
    getAccelerationIconsFor(player) {
        const scenarioIcons = this.scenario?.sharedScenarioTracks ?
            this.scenario.zones.reduce((total, zone) =>
                total + zone.accelerationIcons, 0) :
            (this.getScenarioZone(player)?.accelerationIcons ?? 0);

        return scenarioIcons +
            this.getPlayersFor(player).reduce((total, zonePlayer) =>
                total + zonePlayer.accelerationIcons, 0);
    }
    getAccelerationTokensFor(player) {
        const scenarioTokens = this.scenario?.sharedScenarioTracks ?
            this.scenario.zones.reduce((total, zone) =>
                total + zone.accelerationTokens, 0) :
            (this.getScenarioZone(player)?.accelerationTokens ?? 0);

        return scenarioTokens +
            this.getPlayersFor(player).reduce((total, zonePlayer) =>
                total + zonePlayer.accelerationTokens, 0);
    }
    getAccelerationPlusFor(player) {
        return this.getAccelerationIconsFor(player) +
            this.getAccelerationTokensFor(player);
    }
    getAmplificationIconsFor(player) {
        const scenarioIcons = this.scenario?.sharedScenarioTracks ?
            this.scenario.zones.reduce((total, zone) =>
                total + zone.amplificationIcons, 0) :
            (this.getScenarioZone(player)?.amplificationIcons ?? 0);

        return scenarioIcons +
            this.getPlayersFor(player).reduce((total, zonePlayer) =>
                total + zonePlayer.amplificationIcons, 0);
    }
    hasCrisisFor(player) {
        const scenarioHasCrisis = this.scenario?.sharedScenarioTracks ?
            this.scenario.zones.some(zone => zone.hasCrisis) :
            Boolean(this.getScenarioZone(player)?.hasCrisis);

        return scenarioHasCrisis ||
            this.getPlayersFor(player).some(zonePlayer => zonePlayer.hasCrisis);
    }
    get match() {
        return this;
    }
    get minions() {
        let minions = [];

        this.players.forEach(player => {
            minions = minions.concat(player.minions);
        });

        return minions;
    }
    get numPlayers() {
        return this.players.length;
    }
    get objectToRefresh() {
        return 'match';
    }
    async refresh() {
        const isCurrentMatch = () =>
            typeof this.mc.getMatch !== 'function' ||
            this.mc.getMatch(this.name) === this;
        if (!isCurrentMatch()) {
            return;
        }

        const matchState = await this.toObjWithPlayableHands();
        if (!isCurrentMatch()) {
            return matchState;
        }

        this.mc.mcSocket.send(
            this.name,
            REFRESH_EVENTS[this.objectToRefresh],
            matchState
        );

        return matchState;
    }
    async finishGame(reason) {
        if (!reason) {
            throw new Error('Falta el motivo por el que ha terminado la partida.');
        }
        if (this.gameOverReason) {
            return;
        }

        this.playing = false;
        this.gameOverReason = reason;
        this.actionRequest = null;

        if (this.phase === PHASE_PLAYERS && this.currentTurnPlayer) {
            this.mc.mcSocket.dispatch(
                this.name,
                EVENTS.TURN.END,
                {gameOver: true}
            );
        }

        await this.persist();
        await this.refresh();
    }
    get orderedPlayers() {
        const startIndex = this.players.indexOf(
            this.initialPlayer || this.currentPlayer
        );
        if (startIndex < 0) {
            return [];
        }

        return this.players.slice(startIndex).concat(
            this.players.slice(0, startIndex)
        );
    }
    get schemes() {
        return this.scenario.schemes;
    }
    get sideSchemes() {
        return this.scenario.sideSchemes;
    }
    get villain() {
        return path(this, 'scenario.villain');
    }
    addPlayer(player) {
        if (this.numPlayers < 4) {
            this.players.push(player);
        }
    }
    addScenario(scenario) {
        this.scenario = scenario;
    }
    createObligations() {
        const obligations = [];

        this.players.forEach(player => {
            player.superhero.obligations.forEach(card => {
                if (!card.owner) {
                    card.owner = player;
                }

                obligations.push(card);
            });
        });

        return obligations;
    }
    createPlayer({
        id,
        name,
        userId,
        superhero,
        initial = false,
        config = {}
    }) {
        const player = new Player({
            id,
            name,
            userId,
            superhero,
            initial,
            config,
            match: this
        });

        this.addPlayer(player);

        return player;
    }
    discardUntil(condition, removeFromDiscard = false, discardedCards) {
        return this.scenario.discardUntil(
            condition,
            removeFromDiscard,
            discardedCards
        );
    }
    drawEncounterCards(count = 1) {
        return this.scenario.drawEncounterCards(count);
    }
    drawInitial() {
        return this.promisesSequential(this.players, async player => {
            await player.superhero.initTriggers();

            return player.fillHand();
        });
    }
    getPlayer(player) {
        const playerById = this.players.find(_player => _player.id === player);
        if (playerById) {
            return playerById;
        }

        const playersByName = this.players.filter(_player =>
            _player.name === player || _player.userId === player
        );

        return playersByName.length === 1 ? playersByName[0] : undefined;
    }
    getScenarioAbilityAvailabilityPlayer() {
        const request = this.actionRequest;
        if (request?.status === 'accepted') {
            const target = this.getPlayer(request.targetId) ??
                this.getPlayer(request.target);
            if (!target) {
                throw new Error(
                    `No se encontró al jugador solicitado "${request.target}" para calcular la disponibilidad de acciones.`
                );
            }

            return target;
        }

        return this.currentTurnPlayer || this.initialPlayer;
    }
    async selectInitialPlayer() {
        if (this.players.length < 2) {
            return this.initialPlayer;
        }

        if (!this.creatorUserId) {
            if (this.lobbyId) {
                throw new Error(
                    `No se encontró la cuenta creadora de la partida "${this.name}".`
                );
            }

            return this.initialPlayer;
        }

        const creator = this.players.find(player => player.userId === this.creatorUserId);
        if (!creator) {
            throw new Error(
                `No se encontró al creador de la partida "${this.name}" entre sus jugadores.`
            );
        }

        const {selected} = await this.openDialog({
            dialogType: DIALOG_LIST,
            targetPlayer: creator,
            targetPlayerName: creator.name,
            title: 'Elige al jugador inicial',
            subtitle: 'Selecciona quién comenzará la partida.',
            hideOk: true,
            data: {
                options: this.players.map(player => ({
                    text: `${player.name} - ${player.superhero.name}`,
                    image: player.superhero.image,
                    playerId: player.id,
                })),
            },
        });
        const initialPlayer = this.getPlayer(selected?.playerId);
        if (!initialPlayer) {
            throw new Error(
                'No se recibió un jugador válido para comenzar la partida.'
            );
        }

        return this.setInitialPlayer(initialPlayer);
    }
    async setInitialPlayer(initialPlayer) {
        if (!initialPlayer ||
            initialPlayer.defeated ||
            !this.players.includes(initialPlayer)) {
            throw new TypeError('El jugador inicial debe ser un jugador activo de la partida.');
        }

        const previousInitialPlayer = this.initialPlayer;
        this.players.forEach(player => {
            player.initial = player === initialPlayer;
        });

        if (previousInitialPlayer !== initialPlayer) {
            await this.trigger(
                PRIORITY_CONSTANT,
                [TRIGGER_INITIAL_PLAYER_CHANGED],
                {
                    match: this,
                    player: initialPlayer,
                    initialPlayer,
                    previousInitialPlayer,
                }
            );
        }

        return initialPlayer;
    }
    beginPerilResolution(player, card) {
        const resolution = {player, card};
        const wasResolvingPeril = this.isResolvingPeril;

        this.activePerilResolutions.push(resolution);
        if (!wasResolvingPeril) {
            this.publishChatState();
        }

        return resolution;
    }
    endPerilResolution(resolution) {
        const index = this.activePerilResolutions.lastIndexOf(resolution);
        if (index < 0) {
            throw new Error('No se encontró la resolución de Peligro que debía finalizar.');
        }

        this.activePerilResolutions.splice(index, 1);
        if (!this.isResolvingPeril) {
            this.publishChatState();
        }
    }
    isPlayerRestrictedByPeril(player) {
        const resolvingPlayer = this.activePerilResolutions.at(-1)?.player;

        return Boolean(resolvingPlayer && player !== resolvingPlayer);
    }
    getChatState() {
        return {
            enabled: this.chatEnabled,
            messages: this.chatEnabled ? this.chatMessages.slice() : [],
        };
    }
    publishChatState() {
        if (this.mc?.mcSocket?.io) {
            this.mc.mcSocket.send(
                this.name,
                EVENTS.CHAT.STATE,
                this.getChatState()
            );
        }
    }
    addChatMessage(message) {
        if (!this.chatEnabled) {
            throw new Error('El chat está deshabilitado durante la resolución de Peligro.');
        }

        this.chatMessages.push(message);
        this.chatMessages = this.chatMessages.slice(-100);
    }
    async initMatch(expert = false) {
        // Obligation
        const obligations = this.createObligations();
        // Nemesis
        this.initNemesis();
        // Shuffle Player decks
        this.initPlayers();
        await this.selectInitialPlayer();
        const player = this.initialPlayer;
        // Put Villain and Scheme &
        // Create Encounter Deck and Shuffle &
        // Put setup cards into play &
        // Resolve Setup Main Scheme
        await this.initScenario(obligations, expert);

        // Step 11: Setup cards in decks
        await this.resolveSetupDecks();

        // Resolve When reveal Main Scheme &
        // Resolve When reveal Villain
        await this.resolveWhenReveal(player);
        // Setup campaign
        this.setupCampaign();
        // Draw cards

        //this.players[0].deck.cards.sort(a => a.name === 'Intuición heróica' || a.name === 'Mockingbird' ? -1 : 0)
        //this.players[0].deck.cards.sort(a => a.name === 'Webbed Up' ? -1 : 0)
        //const card = this.players[0].deck.cards.find(a => a.resources.some(r => r === RESOURCE_WILD))
        //this.players[0].deck.cards.splice(6, 0, card);

        await this.drawInitial();
        // Mulligan
        await this.mulligan();

        // Step 16: Setup cards from hand or play
        await this.resolveSetupPlayer();

        // Resolve Setup Identity
        //this.scenario.deck.cards.sort(a => a.name === 'Shadow of the Past' ? -1 : 1)
        //this.scenario.deck.cards.sort(a => a.isMinion ? -1 : 1)
        this.initialized = true;
        if (this.autoSave === false) {
            const wasInitializing = this.initializing;
            this.initializing = false;
            this.playing = true;
            let recoverySnapshot;
            try {
                recoverySnapshot = this.mc.persistMatch(this);
            } finally {
                this.initializing = wasInitializing;
            }
            await recoverySnapshot;
        }
        this.startMatch().catch(error => {
            if (this.mc.getMatch(this.name) === this) {
                console.error(`Match "${this.name}" stopped unexpectedly`, error);
            }
        });
    }
    initNemesis() {
        return this.players.map(player => {
            return player.initNemesis();
        });
    }
    initPlayers() {
        let hasInitial = false;

        const players = this.players.map(player => {
            hasInitial = hasInitial || player.initial;

            return player.initPlayer();
        });

        if (!hasInitial) {
            this.players[0].initial = true;
        }

        return players;
    }
    async initScenario(obligations, expert = false) {
        await this.scenario.initScenario(obligations, expert);
    }
    isUniqueCard(card) {
        const zone = card.scenarioZone ??
            card.controller?.scenarioZone ??
            card.owner?.scenarioZone ??
            this.getScenarioZone();
        const scenarioZones = this.scenario?.sharedScenarioTracks ?
            this.scenario.zones :
            [zone].filter(Boolean);
        const zonePlayers = this.scenario?.sharedScenarioTracks ?
            this.players :
            zone?.players ?? this.players;
        const cardsInPlay = [
            ...scenarioZones.flatMap(scenarioZone => [
                scenarioZone.currentVillain,
                scenarioZone.currentScheme,
                ...(scenarioZone.cards ?? []),
            ]),
            ...zonePlayers.flatMap(player => [
                player.superhero,
                ...player.gameZone.cards,
                ...player.gameZone.minions,
            ]),
        ].filter(Boolean);

        return cardsInPlay.some(other =>
            other !== card &&
            !(other.isVillain && card.isVillain) &&
            cardsShareUniqueIdentity(other, card));
    }
    listen(endpoint, callback, once) {
        this.mc.mcSocket.listen(this.name, endpoint, callback, once);
    }
    async mulligan() {
        const results = await Promise
            .all(this.players
                .map(player => player
                    .mulligan()));

        this.mc.mcSocket.send(
            this.name,
            EVENTS.MATCH.MULLIGAN_COMPLETE,
            {match: this.name},
        );

        return results;
    }
    openDialog(params) {
        const {mc} = this;

        return mc.dialog.openDialog(this, params);
    }
    removeCard(card) {
        this.removedCards.push(card);
    }
    addToVictoryDisplay(card) {
        const removedIndex = this.removedCards.indexOf(card);
        if (removedIndex !== -1) {
            this.removedCards.splice(removedIndex, 1);
        }
        if (!this.victoryDisplay.includes(card)) {
            this.victoryDisplay.push(card);
        }
    }
    removeCardFromEncountersDeck(card) {
        this.scenario.removeCardFromDeck(card);
    }
    persist() {
        if (this.autoSave === false) {
            return Promise.resolve();
        }

        return this.mc.persistMatch(this);
    }
    async resolveWhenReveal(player) {
        await this.getScenarioZone(player).resolveWhenReveal(player);
    }
    searchCard(condition, player) {
        let card = this.scenario.searchCard(condition, player);
        if (card) {
            return card;
        }

        this.getPlayersFor(player).find(zonePlayer => {
            card = zonePlayer.searchCard(condition);

            return card;
        });

        return card;
    }
    searchCards(condition, player) {
        const zones = player ?
            [this.getScenarioZone(player)] :
            this.scenario.zones;
        const cards = zones.flatMap(zone => zone.searchCards(condition));
        const zonePlayers = this.getPlayersFor(player);
        const cardsInPlayerZones = cards
            .concat(zonePlayers.reduce((ret, zonePlayer) =>
                ret.concat(zonePlayer.gameZone.searchCards(condition)),
                []));

        const minions = zonePlayers.flatMap(zonePlayer =>
            zonePlayer.minions ?? []);

        return cardsInPlayerZones.concat(minions.filter(minion =>
            !cardsInPlayerZones.includes(minion) &&
            checkCondition(minion, condition)));
    }
    startMatch() {
        this.playing = true;
        const playMatchEffect = new PlayMatchEffect({
            match: this,
        });

        return playMatchEffect.runEffect({});
    }
    async resolveSetupDecks() {
        await this.promisesSequential(this.players, async player => {
            const permanentCards = player.deck.cards.filter(card =>
                card.permanent);
            permanentCards.forEach(card => {
                player.deck.removeCardFromDeck(card);
                this.scenario.addApart(card);
            });

            const setupCards = player.deck.cards.filter(card =>
                card.setupKeyword ||
                card.currentSide.abilities.some(ability => ability.isSetup));
            await this.promisesSequential(setupCards, async card => {
                player.deck.removeCardFromDeck(card);
                await player.deck.checkCycle?.();
                const putPlayEffect = new PutPlayEffect({
                    card,
                    controller: player,
                    match: this,
                });
                await putPlayEffect.runEffect({player, force: true});
                await card.setup({player});
            });
        });

        const scenarioSetupCards = [...new Set([
            ...this.scenario.deck.cards,
            ...this.scenario.apart,
        ])].filter(card =>
            (card.setupKeyword &&
                !this.scenario.isSetupKeywordExcluded(card)) ||
            card.currentSide.abilities.some(ability => ability.isSetup));
        await this.promisesSequential(scenarioSetupCards, async card => {
            if (this.scenario.deck.cards.includes(card)) {
                this.scenario.deck.removeCardFromDeck(card);
                await this.scenario.deck.checkCycle?.();
            } else {
                const index = this.scenario.apart.indexOf(card);
                if (index >= 0) {
                    this.scenario.apart.splice(index, 1);
                }
            }
            const controller = card.isPlayerCard ?
                this.initialPlayer :
                this.scenario;
            const putPlayEffect = new PutPlayEffect({
                card,
                controller,
                match: this,
            });
            await putPlayEffect.runEffect({player: this.initialPlayer, force: true});
            await card.setup({player: this.initialPlayer});
        });
    }
    async resolveSetupPlayer() {
        await this.promisesSequential(this.players, async player => {
            await player.superhero.setup({player});

            const setupCards = player.gameZone.cards.filter(card => card.currentSide.abilities.some(a => a.isSetup));
            await this.promisesSequential(setupCards, async card => {
                await card.setup({player});
            });
        });
    }
    setupCampaign() {

    }
    toObj() {
        const {
            currentTurnPlayer,
            id,
            name,
            phase,
            playing,
            gameOverReason,
            players,
            scenario,
            removedCards,
            victoryDisplay,
        } = this;

        return {
            ...super.toObj(),
            currentTurnPlayer: currentTurnPlayer?.id ??
                currentTurnPlayer?.userId ??
                currentTurnPlayer?.name ??
                null,
            id,
            name,
            ...(this.creatorUserId ? {creatorUserId: this.creatorUserId} : {}),
            autoSave: this.autoSave !== false,
            phase,
            playing,
            gameOverReason,
            ...(this.actionRequest ? {actionRequest: {
                requester: this.actionRequest.requester,
                ...(this.actionRequest.requesterUserId ? {
                    requesterId: this.actionRequest.requesterId ??
                        this.actionRequest.requesterUserId,
                } : {}),
                target: this.actionRequest.target,
                ...(this.actionRequest.targetUserId ? {
                    targetId: this.actionRequest.targetId ??
                        this.actionRequest.targetUserId,
                } : {}),
                status: this.actionRequest.status,
            }} : {}),
            players: players.map(player => player.toObj()),
            scenario: scenario && scenario.toObj(),
            removedCards: removedCards.map(card => {
                const playerOwner = players.find(player =>
                    player === card.owner ||
                    player.superhero?.nemesis?.includes(card));
                const originalOwner = playerOwner ?
                    {type: 'player', id: playerOwner.id} :
                    scenario && card.owner === scenario ?
                        {type: 'scenario'} :
                        undefined;

                return {
                    ...card.toObj(),
                    ...(originalOwner ? {originalOwner} : {}),
                };
            }),
            victoryDisplay: victoryDisplay.map(card => card.toObj()),
        };
    }
    async toObjWithPlayableHands() {
        const players = await Promise.all(
            this.players.map(player => player.toObjWithPlayableHand())
        );
        const scenario = this.scenario &&
            await this.scenario.toObjWithAbilityAvailability(
                this.getScenarioAbilityAvailabilityPlayer()
            );

        return {
            ...this.toObj(),
            players,
            scenario,
        };
    }
}