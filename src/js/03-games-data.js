
/* The Games Room catalogue. Built 16 Nov 2026.
 Player plays mainly on PS5, so PS5 is the primary platform; PC is kept only where noted (R.E.P.O., Dawn of War IV, some fresh items).
 Audience scores: Steam user review percentages from the Raijin chart (undated, fetched this session), used as a proxy because PlayStation Store ratings were not reachable. Only titles on that chart carry aud.
 Critic scores: only Order of the Sinking Star (OpenCritic 85, fetched). No others verified.
 PS5 availability VERIFIED by pages this session: Satisfactory (Push Square), Starfield (VGC), Enshrouded 1.0, Football Manager 27 (Gematsu headline), Mycopunk, Keeper, Final Fantasy Resonance, Uncanyon (Game Informer), Order of the Sinking Star (OpenCritic). All other PS5 flags come from general knowledge and were NOT verified; some are PS4 versions that play on PS5.
 PS Plus (on:["PS Plus"]) only where a fetched page (Gematsu, Push Square) lists it in the Nov 2026 catalogue.
 Hours (HowLongToBeat), PEGI, genres of year and developers beyond fetched pages are from general knowledge; hours and cert are omitted. Mac: only Football Manager 27 verified.
 Steam store pages were blocked; store fields are search queries only. YouTube, Eurogamer, RPS, HLTB were not reachable, so links are only pages fetched this session. */
const GAMES={"titles":[{"id":"g_sat","w":"ai","t":"Satisfactory","a":"Coffee Stain Studios","y":"2024","form":"Simulation","lvl":"Demanding","len":"Long","modes":["Single-player","Co-op"],"platforms":["PS5"],"tags":["factory building","first-person","automation"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":97},"hook":"Build sprawling factories on an alien planet in first person.","syn":"You are dropped on a planet and told to extract resources and automate production. You design conveyor lines, power grids and vehicles, alone or with friends. PS5 version released 4 Nov 2025 (Push Square).","why":"Automation puzzles with real systems thinking, and it is very good-looking.","best":"Long evenings when you want to optimise something.","like":["g_rw","g_cs2","g_civ7"],"psstore":"Satisfactory PS5","yt":"Satisfactory official trailer","store":"Satisfactory"},
{"id":"g_civ7","w":"ai","t":"Sid Meier's Civilization VII","a":"Firaxis Games","y":"2025","form":"Strategy","lvl":"Moderate","len":"Long","modes":["Single-player","Online"],"platforms":["PS5"],"tags":["4X","turn-based","history"],"hook":"Lead a nation through three ages of history in the classic 4X series.","syn":"You found cities, research, trade and fight across several eras, changing civilisation as the ages turn. Turns are the unit of play, so you can stop at any point.","why":"The flagship of the genre, with a controller-friendly console edition.","best":"Long-form play in short bites, one turn at a time.","like":["g_civ6","g_ck3","g_aoe2"],"psstore":"Sid Meier's Civilization VII PS5","yt":"Sid Meier's Civilization VII official trailer","store":"Sid Meier's Civilization VII"},
{"id":"g_civ6","w":"ai","t":"Sid Meier's Civilization VI","a":"Firaxis Games","y":"2016","form":"Strategy","lvl":"Moderate","len":"Long","modes":["Single-player","Online"],"platforms":["PS5"],"tags":["4X","turn-based","empire"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":86},"hook":"Build an empire to stand the test of time.","syn":"Choose a leader, found a capital and expand through exploration, science, culture and war across the eras.","why":"Deep, forgiving and widely available, with plenty of expansions.","best":"Slow-burn campaigns over many evenings.","like":["g_civ7","g_stel","g_aoe2"],"psstore":"Sid Meier's Civilization VI PS5","yt":"Sid Meier's Civilization VI official trailer","store":"Sid Meier's Civilization VI"},
{"id":"g_cs","w":"ai","t":"Cities: Skylines","a":"Colossal Order","y":"2015","form":"Simulation","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["city builder","traffic","systems"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":93},"hook":"Plan and run a city, from roads to power to rubbish.","syn":"You zone districts, lay out roads and services and keep the budget and traffic flowing as the population grows. PS5 version is the remastered edition.","why":"A systems-thinking classic about trade-offs in a connected network.","best":"Evenings of tinkering with no pressure.","like":["g_cs2","g_tro6","g_sat"],"psstore":"Cities: Skylines PS5","yt":"Cities: Skylines official trailer","store":"Cities: Skylines"},
{"id":"g_cs2","w":"ai","t":"Cities: Skylines II","a":"Colossal Order","y":"2023","form":"Simulation","lvl":"Demanding","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["city builder","economy","systems"],"hook":"The sequel adds a far more detailed economy and simulation.","syn":"You design a city with deeper supply chains, zoning, transport and services. The simulation is much more granular than the first game.","why":"A bigger, harder city-builder for fans of complex systems.","best":"People who enjoy planning and tuning an economy.","like":["g_cs","g_tro6","g_sat"],"psstore":"Cities: Skylines II PS5","yt":"Cities: Skylines II official trailer","store":"Cities: Skylines II"},
{"id":"g_ck3","w":"ai","t":"Crusader Kings III","a":"Paradox Development Studio","y":"2020","form":"Strategy","lvl":"Demanding","len":"Long","modes":["Single-player","Online"],"platforms":["PS5"],"tags":["grand strategy","dynasty","emergent stories"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":90},"hook":"Guide a medieval dynasty across generations.","syn":"You play a ruler and their family through intrigue, marriage, war and faith. The stories come from characters, not scripted missions. Silk and Silver expansion lands 17 Nov 2026 (PC Gamer calendar).","why":"Leadership, politics and people management dressed as medieval drama.","best":"Those who want a character-driven strategy game.","like":["g_civ6","g_stel","g_aoe2"],"psstore":"Crusader Kings III PS5","yt":"Crusader Kings III official trailer","store":"Crusader Kings III"},
{"id":"g_fp","w":"ai","t":"Frostpunk (Console Edition)","a":"11 bit studios","y":"2018","form":"Strategy","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["survival","city builder","moral choices"],"hook":"Keep a city alive in a frozen world, whatever it costs.","syn":"You manage heat, food and hope as an endless winter closes in. Laws and choices shape what kind of society survives.","why":"Leadership dilemmas with real weight.","best":"A focused few evenings of tough decisions.","like":["g_tro6","g_cs","g_sat"],"psstore":"Frostpunk (Console Edition) PS5","yt":"Frostpunk (Console Edition) official trailer","store":"Frostpunk (Console Edition)"},
{"id":"g_aoe2","w":"ai","t":"Age of Empires II: Definitive Edition","a":"Forgotten Empires","y":"2019","form":"Strategy","lvl":"Moderate","len":"Long","modes":["Single-player","Online"],"platforms":["PS5"],"tags":["RTS","history","classic"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":95},"hook":"The classic medieval real-time strategy, remastered.","syn":"You gather resources, build an economy and army and battle through historical campaigns or online skirmishes.","why":"A benchmark RTS that rewards planning and build orders.","best":"Fans of RTS who want depth and nostalgia.","like":["g_civ6","g_ck3","g_stel"],"psstore":"Age of Empires II: Definitive Edition PS5","yt":"Age of Empires II: Definitive Edition official trailer","store":"Age of Empires II: Definitive Edition"},
{"id":"g_pc2","w":"ai","t":"Planet Coaster 2","a":"Frontier Developments","y":"2024","form":"Simulation","lvl":"Light","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["theme park","creative","management"],"hook":"Design and run theme parks, with water parks added.","syn":"You build rides and layouts, then run the park's finances and guests. A British studio, based in Cambridge.","why":"Relaxed management with room to be creative.","best":"Calm evenings of building.","like":["g_pz","g_tc","g_cs"],"psstore":"Planet Coaster 2 PS5","yt":"Planet Coaster 2 official trailer","store":"Planet Coaster 2"},
{"id":"g_pz","w":"ai","t":"Planet Zoo","a":"Frontier Developments","y":"2019","form":"Simulation","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["zoo","management","animals"],"hook":"Build and manage a zoo with animals that behave like the real thing.","syn":"You design habitats, balance welfare and the budget and keep visitors happy.","why":"Careful systems with an emotional pull.","best":"People who like caring management.","like":["g_pc2","g_tc","g_cs"],"psstore":"Planet Zoo PS5","yt":"Planet Zoo official trailer","store":"Planet Zoo"},
{"id":"g_tc","w":"ai","t":"Two Point Campus","a":"Two Point Studios","y":"2022","form":"Simulation","lvl":"Light","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["management","comedy","British"],"hook":"Run a university with a very British sense of humour.","syn":"You design campuses, courses and staff rotas while keeping students happy and funds healthy.","why":"Warm, funny management that is easy to learn.","best":"Light-touch management after a busy day.","like":["g_pz","g_pc2","g_cs"],"psstore":"Two Point Campus PS5","yt":"Two Point Campus official trailer","store":"Two Point Campus"},
{"id":"g_tro6","w":"ai","t":"Tropico 6","a":"Limbic Entertainment","y":"2019","form":"Strategy","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["city builder","politics","satire"],"hook":"Rule a Caribbean island as El Presidente.","syn":"You grow an economy, juggle factions and decide how far to bend the rules. Humour runs through the politics.","why":"Leadership trade-offs played for laughs.","best":"Anyone wanting a lighter city builder.","like":["g_cs","g_fp","g_cs2"],"psstore":"Tropico 6 PS5","yt":"Tropico 6 official trailer","store":"Tropico 6"},
{"id":"g_stel","w":"ai","t":"Stellaris (Console Edition)","a":"Paradox Development Studio","y":"2016","form":"Strategy","lvl":"Demanding","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["space","4X","sci-fi"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":86},"hook":"Build a galactic empire from a single homeworld.","syn":"You explore, expand, trade and war across a generated galaxy, with events that add story.","why":"Space strategy that suits a science fiction fan.","best":"Long campaigns with plenty of tinkering.","like":["g_ck3","g_civ6","g_sat"],"psstore":"Stellaris (Console Edition) PS5","yt":"Stellaris (Console Edition) official trailer","store":"Stellaris (Console Edition)"},
{"id":"g_rw","w":"ai","t":"RimWorld (Console Edition)","a":"Ludeon Studios","y":"2018","form":"Simulation","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["colony","story generator","sci-fi"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":98},"hook":"Guide stranded colonists, with an AI storyteller driving events.","syn":"You manage a small colony on a distant world, and an AI storyteller picks the raids, weather and surprises that follow.","why":"An award-winning story generator that is also a lesson in resilience.","best":"Players who like emergent stories.","like":["g_sat","g_fp","g_stel"],"psstore":"RimWorld (Console Edition) PS5","yt":"RimWorld (Console Edition) official trailer","store":"RimWorld (Console Edition)"},
{"id":"g_me","w":"sf","t":"Mass Effect Legendary Edition","a":"BioWare","y":"2021","form":"RPG","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["space opera","choices","trilogy"],"hook":"Remastered trilogy of Commander Shepard's fight to save the galaxy.","syn":"You lead a crew across the galaxy as an ancient threat returns. Choices carry over from game to game. The PS4 release plays on PS5.","why":"The great science fiction RPG about leadership and team.","best":"A long, immersive commitment.","like":["g_ow","g_cp","g_sf"],"psstore":"Mass Effect Legendary Edition PS5","yt":"Mass Effect Legendary Edition official trailer","store":"Mass Effect Legendary Edition"},
{"id":"g_ow","w":"sf","t":"Outer Wilds","a":"Mobius Digital","y":"2019","form":"Adventure","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["space","mystery","time loop"],"hook":"Explore a solar system stuck in a time loop.","syn":"You have 22 minutes before the sun explodes and then you wake again. What you learn is the only thing that carries over.","why":"A science and curiosity masterpiece.","best":"Quiet focus without spoilers.","like":["g_tp2","g_ci","g_dis"],"psstore":"Outer Wilds PS5","yt":"Outer Wilds official trailer","store":"Outer Wilds"},
{"id":"g_dis","w":"sf","t":"Disco Elysium: The Final Cut","a":"ZA/UM","y":"2019","form":"RPG","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["detective","dialogue","political"],"hook":"A detective with amnesia solves a murder through conversation.","syn":"You investigate a city using skills that argue with you. There is no combat, only talk and choice.","why":"Brilliant writing and a study in character.","best":"People who read for pleasure.","like":["g_bg3","g_ci","g_ow"],"psstore":"Disco Elysium: The Final Cut PS5","yt":"Disco Elysium: The Final Cut official trailer","store":"Disco Elysium: The Final Cut"},
{"id":"g_cp","w":"sf","t":"Cyberpunk 2077","a":"CD Projekt Red","y":"2020","form":"RPG","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["open world","cyberpunk","story"],"hook":"An open-world RPG set in the neon city of Night City.","syn":"You play V, a mercenary, chasing a chip that could grant immortality. Phantom Liberty expansion adds a spy thriller.","why":"Fixed and polished since launch; strong sci-fi storytelling.","best":"Anyone who likes a big world.","like":["g_me","g_dst2","g_sf"],"psstore":"Cyberpunk 2077 PS5","yt":"Cyberpunk 2077 official trailer","store":"Cyberpunk 2077"},
{"id":"g_bg3","w":"sf","t":"Baldur's Gate 3","a":"Larian Studios","y":"2023","form":"RPG","lvl":"Moderate","len":"Long","modes":["Single-player","Co-op"],"platforms":["PS5"],"tags":["fantasy","turn-based","choices"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":97},"hook":"A vast, reactive turn-based fantasy RPG.","syn":"Mind flayer parasites put you and your companions in a race against time, with choices that change the story.","why":"One of the best-reviewed games on Steam.","best":"A long journey, solo or in co-op.","like":["g_dis","g_cp","g_clair"],"psstore":"Baldur's Gate 3 PS5","yt":"Baldur's Gate 3 official trailer","store":"Baldur's Gate 3"},
{"id":"g_det","w":"sf","t":"Detroit: Become Human","a":"Quantic Dream","y":"2018","form":"Adventure","lvl":"Light","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["androids","branching","PlayStation"],"hook":"Three androids, one choice-driven story about what it means to be alive.","syn":"You switch between three androids in near-future Detroit as their paths branch on your decisions.","why":"A PlayStation-born story about AI and rights.","best":"Relaxed evenings, controller in hand.","like":["g_dst2","g_me","g_ow"],"psstore":"Detroit: Become Human PS5","yt":"Detroit: Become Human official trailer","store":"Detroit: Become Human"},
{"id":"g_tp2","w":"sf","t":"The Talos Principle 2","a":"Croteam","y":"2023","form":"Puzzle","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["philosophy","puzzle","AI"],"hook":"Philosophical puzzles about a society of robots.","syn":"You explore a new world as a synthetic mind, solving puzzle chambers and debating what humanity left behind.","why":"Ideas about AI and consciousness, with clever puzzles.","best":"Slow evenings of thinking.","like":["g_ow","g_dis","g_ci"],"psstore":"The Talos Principle 2 PS5","yt":"The Talos Principle 2 official trailer","store":"The Talos Principle 2"},
{"id":"g_sf","w":"sf","t":"Starfield","a":"Bethesda Game Studios","y":"2023","form":"RPG","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["space","exploration","open world"],"hook":"Bethesda's space RPG of exploration.","syn":"You join a group of explorers hunting for mysterious artefacts across hundreds of planets. PS5 release 7 Apr 2026 with all earlier content (VGC).","why":"A big, calm space sandbox, newly on PS5.","best":"Long play with plenty to see.","like":["g_me","g_cp","g_ow"],"psstore":"Starfield PS5","yt":"Starfield official trailer","store":"Starfield"},
{"id":"g_ci","w":"sf","t":"Citizen Sleeper","a":"Jump Over The Age","y":"2022","form":"RPG","lvl":"Light","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["dice","sci-fi","narrative"],"hook":"Survive on a space station as an escaped digital mind.","syn":"You roll dice each cycle to decide what to do, and relationships and work shape the tale.","why":"A small, humane story about precarity.","best":"Short sessions.","like":["g_tp2","g_dis","g_ow"],"psstore":"Citizen Sleeper PS5","yt":"Citizen Sleeper official trailer","store":"Citizen Sleeper"},
{"id":"g_dst2","w":"sf","t":"Death Stranding 2: On the Beach","a":"Kojima Productions","y":"2025","form":"Adventure","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["Kojima","traversal","PlayStation"],"hook":"Kojima's follow-up about reconnecting a broken world.","syn":"You carry cargo across hostile terrain as part of a mission to link survivors. Added to PS Plus Extra/Premium catalogue worldwide on 17 Nov 2026 (Gematsu).","why":"A distinctive, thoughtful PS5 sci-fi.","best":"Deliberate, atmospheric play.","like":["g_det","g_hfw","g_me"],"psstore":"Death Stranding 2: On the Beach PS5","yt":"Death Stranding 2: On the Beach official trailer","store":"Death Stranding 2: On the Beach"},
{"id":"g_hfw","w":"sf","t":"Horizon Forbidden West","a":"Guerrilla Games","y":"2022","form":"RPG","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["open world","robots","PlayStation"],"hook":"A hunter takes on machine beasts in a post-human world.","syn":"You explore a vast West Coast, hunting machines with bow and traps as secrets of the old world unfold. In PS Plus Extra, November 2026 (Push Square).","why":"Gorgeous and science-led.","best":"Long evenings.","like":["g_cp","g_sf","g_dst2"],"psstore":"Horizon Forbidden West PS5","yt":"Horizon Forbidden West official trailer","store":"Horizon Forbidden West"},
{"id":"g_clair","w":"sf","t":"Clair Obscur: Expedition 33","a":"Sandfall Interactive","y":"2025","form":"RPG","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["turn-based","fantasy","acclaimed"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":95},"hook":"A turn-based RPG with real-time dodging and parrying.","syn":"Each year the Paintress erases everyone of a certain age; an expedition sets out to stop her.","why":"A modern RPG hit with strong player reception.","best":"Players who like a gripping story.","like":["g_bg3","g_dis","g_hfw"],"psstore":"Clair Obscur: Expedition 33 PS5","yt":"Clair Obscur: Expedition 33 official trailer","store":"Clair Obscur: Expedition 33"},
{"id":"g_atom","w":"sf","t":"Atomfall","a":"Rebellion","y":"2025","form":"Adventure","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["British","survival","post-apocalypse"],"hook":"A survival adventure set in a quarantined 1960s Lake District.","syn":"After the Windscale disaster you explore an irradiated English countryside piecing together what happened. Added to PS Plus catalogue 17 Nov 2026 (Gematsu).","why":"British setting and ideas-led.","best":"Open-ended play.","like":["g_hfw","g_dst2","g_det"],"psstore":"Atomfall PS5","yt":"Atomfall official trailer","store":"Atomfall"},
{"id":"g_mr","w":"sf","t":"Metro Redux","a":"4A Games","y":"2014","form":"Adventure","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["post-apocalypse","shooter","story"],"hook":"Two atmospheric journeys through the Moscow Metro.","syn":"You survive a ruined Russia underground, scavenging and sneaking. PS Plus Premium, November 2026 (Push Square).","why":"Story-led and tense.","best":"Short bursts.","like":["g_atom","g_me","g_hfw"],"psstore":"Metro Redux PS5","yt":"Metro Redux official trailer","store":"Metro Redux"},
{"id":"g_sdv","w":"sci","t":"Stardew Valley","a":"ConcernedApe","y":"2016","form":"Simulation","lvl":"Light","len":"Long","modes":["Single-player","Co-op"],"platforms":["PS5"],"tags":["farming","cosy","relaxing"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":98},"hook":"Inherit a farm and build a gentle new life.","syn":"You farm, fish, mine and befriend a village across the seasons.","why":"The comfort game against which others are judged.","best":"Ten minutes a day.","like":["g_dor","g_hike","g_unp"],"psstore":"Stardew Valley PS5","yt":"Stardew Valley official trailer","store":"Stardew Valley"},
{"id":"g_wit","w":"sci","t":"The Witness","a":"Thekla","y":"2016","form":"Puzzle","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["puzzle","island","open"],"hook":"Hundreds of line puzzles on a beautiful island.","syn":"You explore freely and learn the rules by observation.","why":"A masterclass in teaching through play.","best":"Slow thoughtful evenings.","like":["g_obra","g_obra","g_vf"],"psstore":"The Witness PS5","yt":"The Witness official trailer","store":"The Witness"},
{"id":"g_obra","w":"sci","t":"Return of the Obra Dinn","a":"Lucas Pope","y":"2018","form":"Puzzle","lvl":"Moderate","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["detective","deduction","1-bit"],"hook":"Work out who died and how aboard a ghost ship.","syn":"With a magic watch you step into frozen death scenes and fill in a logbook.","why":"Pure deduction.","best":"Two or three focused sittings.","like":["g_wit","g_vf","g_coc"],"psstore":"Return of the Obra Dinn PS5","yt":"Return of the Obra Dinn official trailer","store":"Return of the Obra Dinn"},
{"id":"g_unp","w":"sci","t":"Unpacking","a":"Witch Beam","y":"2021","form":"Puzzle","lvl":"Light","len":"Short","modes":["Single-player"],"platforms":["PS5"],"tags":["cosy","story","relaxing"],"hook":"Tell a life story by unpacking boxes.","syn":"You place belongings in each new home and a life emerges.","why":"Under five hours of gentle storytelling.","best":"One evening.","like":["g_hike","g_dor","g_sdv"],"psstore":"Unpacking PS5","yt":"Unpacking official trailer","store":"Unpacking"},
{"id":"g_hike","w":"sci","t":"A Short Hike","a":"adamgryu","y":"2019","form":"Adventure","lvl":"Light","len":"Short","modes":["Single-player"],"platforms":["PS5"],"tags":["cosy","exploration","short"],"hook":"Climb a mountain on a day off.","syn":"As a small bird you glide, climb and chat your way to the summit.","why":"Calm and charming.","best":"One hour.","like":["g_unp","g_sdv","g_dor"],"psstore":"A Short Hike PS5","yt":"A Short Hike official trailer","store":"A Short Hike"},
{"id":"g_tet","w":"sci","t":"Tetris Effect: Connected","a":"Monstars / Resonair","y":"2020","form":"Puzzle","lvl":"Light","len":"Medium","modes":["Single-player","Online","Co-op"],"platforms":["PS5"],"tags":["music","puzzle","PS5"],"hook":"Tetris turned into a synaesthetic musical experience.","syn":"Stack blocks as light and sound respond to every move.","why":"A PlayStation favourite; excellent with a headset.","best":"Twenty minutes.","like":["g_dor","g_vf","g_wit"],"psstore":"Tetris Effect: Connected PS5","yt":"Tetris Effect: Connected official trailer","store":"Tetris Effect: Connected"},
{"id":"g_dor","w":"sci","t":"Dorfromantik","a":"Toukana Interactive","y":"2022","form":"Puzzle","lvl":"Light","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["tiles","relaxing","building"],"hook":"Place tiles to grow a peaceful landscape.","syn":"You draw tiles from a stack and match forests, villages and rivers.","why":"Zen and low-pressure.","best":"A short evening.","like":["g_tet","g_hike","g_sdv"],"psstore":"Dorfromantik PS5","yt":"Dorfromantik official trailer","store":"Dorfromantik"},
{"id":"g_vf","w":"sci","t":"Viewfinder","a":"Sad Owl Studios","y":"2023","form":"Puzzle","lvl":"Moderate","len":"Short","modes":["Single-player"],"platforms":["PS5"],"tags":["perspective","photos","clever"],"hook":"Photographs become real.","syn":"Frame a picture and place it into the world to create paths.","why":"A fresh idea with a clear arc.","best":"Two evenings.","like":["g_wit","g_coc","g_obra"],"psstore":"Viewfinder PS5","yt":"Viewfinder official trailer","store":"Viewfinder"},
{"id":"g_bal","w":"sci","t":"Balatro","a":"LocalThunk","y":"2024","form":"Puzzle","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["poker","roguelite","deckbuilder"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":98},"hook":"A poker-based roguelite deckbuilder.","syn":"Build hands and play jokers to beat rising targets.","why":"A huge hit that turns into 'one more run'.","best":"Ten-minute runs.","like":["g_sts","g_dor","g_tet"],"psstore":"Balatro PS5","yt":"Balatro official trailer","store":"Balatro"},
{"id":"g_astro","w":"sci","t":"Astro Bot","a":"Team Asobi","y":"2024","form":"Adventure","lvl":"Light","len":"Medium","modes":["Single-player"],"platforms":["PS5"],"tags":["platformer","PlayStation","joy"],"hook":"A joyful PS5 platformer that celebrates PlayStation.","syn":"You rescue crew bots across inventive worlds, with the DualSense used cleverly.","why":"Delight, designed for PS5.","best":"A calm evening.","like":["g_hike","g_tet","g_coc"],"psstore":"Astro Bot PS5","yt":"Astro Bot official trailer","store":"Astro Bot"},
{"id":"g_coc","w":"sci","t":"Cocoon","a":"Geometric Interactive","y":"2023","form":"Puzzle","lvl":"Moderate","len":"Short","modes":["Single-player"],"platforms":["PS5"],"tags":["worlds in worlds","puzzle","short"],"hook":"Carry worlds inside worlds.","syn":"A beetle jumps into orbs that hold other worlds.","why":"Inventive and polished.","best":"One or two evenings.","like":["g_wit","g_vf","g_obra"],"psstore":"Cocoon PS5","yt":"Cocoon official trailer","store":"Cocoon"},
{"id":"g_sts","w":"sci","t":"Slay the Spire","a":"Mega Crit","y":"2019","form":"Strategy","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["deckbuilder","roguelite","turn-based"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":97},"hook":"The deckbuilder that began a genre.","syn":"Climb a spire fighting monsters with a deck you build as you go.","why":"Short runs, depth that lasts.","best":"Twenty-minute runs.","like":["g_bal","g_dor","g_tet"],"psstore":"Slay the Spire PS5","yt":"Slay the Spire official trailer","store":"Slay the Spire"},
{"id":"g_dre","w":"sci","t":"Dredge","a":"Black Salt Games","y":"2023","form":"Adventure","lvl":"Light","len":"Short","modes":["Single-player"],"platforms":["PS5"],"tags":["fishing","eerie","cosy"],"hook":"Fish by day, face eerie things at night.","syn":"You captain a boat, fish and upgrade, while something stirs under the water.","why":"Short and moody.","best":"A weekend.","like":["g_hike","g_coc","g_unp"],"psstore":"Dredge PS5","yt":"Dredge official trailer","store":"Dredge"},
{"id":"g_goose","w":"sci","t":"Untitled Goose Game","a":"House House","y":"2019","form":"Puzzle","lvl":"Light","len":"Short","modes":["Single-player","Co-op"],"platforms":["PS5"],"tags":["comedy","stealth","short"],"hook":"You are a horrible goose.","syn":"Complete to-do lists in a village by honking and stealing.","why":"Funny and brief.","best":"One evening.","like":["g_hike","g_unp","g_dre"],"psstore":"Untitled Goose Game PS5","yt":"Untitled Goose Game official trailer","store":"Untitled Goose Game"},
{"id":"g_fn","w":"lead","t":"Fortnite","a":"Epic Games","y":"2017","form":"Platform","lvl":"Light","len":"Long","modes":["Online","Co-op"],"platforms":["PS5"],"on":["Free to play"],"tags":["user-generated","live service","creative"],"hook":"Battle royale turned platform for player-made islands.","syn":"Beyond battle royale, creators publish their own games with UEFN, and Epic pays them for engagement.","why":"A shift from a game to a creator platform.","best":"Seeing where UGC is heading.","like":["g_rob","g_mc","g_fall"],"psstore":"Fortnite PS5","yt":"Fortnite official trailer","store":"Fortnite"},
{"id":"g_rob","w":"lead","t":"Roblox","a":"Roblox Corporation","y":"2006","form":"Platform","lvl":"Light","len":"Long","modes":["Online","Co-op"],"platforms":["PS5"],"on":["Free to play"],"tags":["user-generated","platform","kids"],"hook":"A platform of millions of player-made games.","syn":"Players build and share experiences; creators earn from them.","why":"The largest user-generated games platform, and what your kids may be playing.","best":"Understanding a generation's play.","like":["g_fn","g_mc","g_fall"],"psstore":"Roblox PS5","yt":"Roblox official trailer","store":"Roblox"},
{"id":"g_mc","w":"lead","t":"Minecraft","a":"Mojang Studios","y":"2011","form":"Platform","lvl":"Light","len":"Long","modes":["Single-player","Co-op","Online"],"platforms":["PS5"],"tags":["sandbox","UGC","modding"],"hook":"The sandbox that taught a generation to build.","syn":"Mine, craft and build alone or with friends, with a vast modding and server world.","why":"A decade of user-made content.","best":"Family co-op.","like":["g_rob","g_fn","g_ck"],"psstore":"Minecraft PS5","yt":"Minecraft official trailer","store":"Minecraft"},
{"id":"g_hd2","w":"lead","t":"Helldivers 2","a":"Arrowhead Game Studios","y":"2024","form":"Live service","lvl":"Moderate","len":"Long","modes":["Co-op","Online"],"platforms":["PS5"],"tags":["live service","co-op","community"],"hook":"Four-player co-op where the community fights a shared war.","syn":"Squads drop on alien worlds; community results steer a galaxy-wide campaign.","why":"A live-service hit that blends gameplay with a shared narrative.","best":"Friends on a Friday night.","like":["g_itt","g_myc","g_ens"],"psstore":"Helldivers 2 PS5","yt":"Helldivers 2 official trailer","store":"Helldivers 2"},
{"id":"g_ens","w":"lead","t":"Enshrouded","a":"Keen Games","y":"2024","form":"Co-op","lvl":"Moderate","len":"Long","modes":["Single-player","Co-op","Online"],"platforms":["PS5"],"tags":["early access to 1.0","survival","co-op"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":86},"hook":"Co-op survival RPG that left early access on 15 Oct 2026.","syn":"Build bases and delve into a ruined fantasy world with up to eight players. 1.0 on PC and PS5 on 15 Oct 2026; Xbox spring 2027 (Game Informer).","why":"A case study in a successful early-access journey.","best":"Friends or family co-op.","like":["g_myc","g_hd2","g_itt"],"psstore":"Enshrouded PS5","yt":"Enshrouded official trailer","store":"Enshrouded"},
{"id":"g_itt","w":"lead","t":"It Takes Two","a":"Hazelight Studios","y":"2021","form":"Co-op","lvl":"Light","len":"Medium","modes":["Co-op"],"platforms":["PS5"],"tags":["co-op only","story","award winner"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":95},"hook":"A co-op-only adventure for two.","syn":"A couple turned into dolls must work together to return to normal.","why":"Showed that co-op-only can be a smash hit.","best":"A partner or child.","like":["g_hd2","g_goose","g_ens"],"psstore":"It Takes Two PS5","yt":"It Takes Two official trailer","store":"It Takes Two"},
{"id":"g_repo","w":"lead","t":"R.E.P.O.","a":"semiwork","y":"2025","form":"Co-op","lvl":"Moderate","len":"Medium","modes":["Co-op","Online"],"platforms":["PC"],"tags":["friend-slop","proximity chat","PC-only"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":96},"hook":"Friend-slop hit: salvage valuables with physics and chaos. PC-only; no PS5 version verified.","syn":"Up to six friends retrieve items from spooky locations with proximity voice chat.","why":"The poster child for the cheap, chaotic co-op hit. Kept despite being PC-only because it defines the trend.","best":"Only if you ever use a PC.","like":["g_itt","g_ens","g_myc"],"yt":"R.E.P.O. official trailer","store":"R.E.P.O."},
{"id":"g_vs","w":"lead","t":"Vampire Survivors","a":"poncle","y":"2022","form":"Live service","lvl":"Light","len":"Medium","modes":["Single-player","Co-op"],"platforms":["PS5"],"tags":["roguelite","short runs","mobile-to-console"],"hook":"A tiny roguelite that spawned a genre.","syn":"Your character fires automatically; you move, collect and power up for thirty minutes.","why":"The genre-founder of 'bullet heaven', with short sessions.","best":"Twenty minutes.","like":["g_bal","g_sts","g_ens"],"psstore":"Vampire Survivors PS5","yt":"Vampire Survivors official trailer","store":"Vampire Survivors"},
{"id":"g_pal","w":"lead","t":"Palworld","a":"Pocketpair","y":"2024","form":"Live service","lvl":"Moderate","len":"Long","modes":["Single-player","Co-op","Online"],"platforms":["PS5"],"tags":["survival","creature collection","early access"],"aud":{"src":"Steam user reviews (proxy; Raijin chart, undated)","score":95},"hook":"Creature-collecting meets survival crafting.","syn":"You catch creatures, put them to work and build a base. Early access phenomenon.","why":"A viral hit and a legal talking point.","best":"Family co-op.","like":["g_ens","g_mc","g_dream"],"psstore":"Palworld PS5","yt":"Palworld official trailer","store":"Palworld"},
{"id":"g_dream","w":"lead","t":"Disney Dreamlight Valley","a":"Gameloft","y":"2023","form":"Simulation","lvl":"Light","len":"Long","modes":["Single-player","Co-op"],"platforms":["PS5"],"tags":["cosy online","live service","seasonal"],"hook":"Cosy life sim with a seasonal live-service model.","syn":"You befriend Disney characters and restore a valley. Keepsake Sea update arrives 18 Nov 2026 (PC Gamer calendar).","why":"Shows cosy games adopting live-service updates.","best":"A relaxed, low-pressure game.","like":["g_sdv","g_mc","g_pal"],"psstore":"Disney Dreamlight Valley PS5","yt":"Disney Dreamlight Valley official trailer","store":"Disney Dreamlight Valley"},
{"id":"g_fall","w":"lead","t":"Fall Guys","a":"Mediatonic","y":"2020","form":"Live service","lvl":"Light","len":"Long","modes":["Online"],"platforms":["PS5"],"on":["Free to play"],"tags":["free-to-play","party","live service"],"hook":"Free party game of colourful obstacle courses.","syn":"Dozens of players race through chaotic rounds. Season-based live service with a creative mode.","why":"Shows how a hit becomes a platform.","best":"Ten-minute rounds.","like":["g_fn","g_rob","g_itt"],"psstore":"Fall Guys PS5","yt":"Fall Guys official trailer","store":"Fall Guys"},
{"id":"g_sot","w":"lead","t":"Sea of Thieves","a":"Rare","y":"2018","form":"Live service","lvl":"Light","len":"Long","modes":["Co-op","Online"],"platforms":["PS5"],"tags":["pirates","live service","British studio"],"hook":"Shared-world pirate adventure by a British studio.","syn":"Crew a ship with friends and sail, plunder and fight.","why":"A story of a bumpy launch turned long-running live game.","best":"Friends on a weekend.","like":["g_itt","g_hd2","g_ens"],"psstore":"Sea of Thieves PS5","yt":"Sea of Thieves official trailer","store":"Sea of Thieves"},
{"id":"g_myc","w":"lead","t":"Mycopunk","a":"Pigeons at Noon","y":"2025","form":"Co-op","lvl":"Moderate","len":"Long","modes":["Co-op","Online"],"platforms":["PS5"],"on":["PS Plus"],"tags":["looter shooter","co-op","early access"],"hook":"Four-player looter shooter on a fungal planet.","syn":"Four players blast fungal aliens and collect gear. PS5 release 20 Oct 2026 (Game Informer); PS Plus Extra in November (Push Square).","why":"A co-op PS5 hit that arrived via PC early access.","best":"Four-friend sessions.","like":["g_hd2","g_ens","g_itt"],"psstore":"Mycopunk PS5","yt":"Mycopunk official trailer","store":"Mycopunk"},
{"id":"g_ck","w":"lead","t":"Core Keeper","a":"Pugstorm","y":"2022","form":"Co-op","lvl":"Light","len":"Long","modes":["Co-op","Online"],"platforms":["PS5"],"tags":["mining","co-op","early access"],"hook":"Underground sandbox adventure for friends.","syn":"Mine, craft and fight in a procedural cavern.","why":"A cosy co-op from the early-access wave.","best":"Evenings with friends.","like":["g_mc","g_ens","g_sdv"],"psstore":"Core Keeper PS5","yt":"Core Keeper official trailer","store":"Core Keeper"}],"fresh":[{"id":"g_fm27","w":"ai","t":"Football Manager 27","a":"Sports Interactive","y":"2026","form":"Simulation","lvl":"Moderate","len":"Long","modes":["Single-player","Online"],"platforms":["PS5","PC","Mac"],"tags":["football","management","Sega"],"hook":"This year's edition, on PS5, PC, Mac and mobile.","syn":"You manage a club from the touchline and boardroom. New: Tactical Effectiveness, Transfer Deadline Day, Shuffle Draft.","why":"The best bridge between leadership and football.","best":"Tottenham or Newport County dreams.","like":["g_civ7","g_cs2","g_sat"],"psstore":"Football Manager 27 PS5","yt":"Football Manager 27 official trailer","store":"Football Manager 27","fresh":true,"rank":1,"date":"2026-11-10","status":"out","when":"Out 10 Nov 2026","buzz":"But Why Tho gave it 8.5; defending in the 3D engine is a weakness."},
{"id":"g_dow4","w":"ai","t":"Warhammer 40,000: Dawn of War IV","a":"KING Art Games","y":"2026","form":"Strategy","lvl":"Moderate","len":"Long","modes":["Single-player","Online"],"platforms":["PC"],"tags":["RTS","sci-fi","Warhammer"],"hook":"The long-awaited sci-fi RTS. PC only: no PS5 version confirmed.","syn":"Command an army in real-time battles in the grim far future.","why":"Kept as the major strategy release of the season even though PC only.","best":"Only for a PC.","like":["g_aoe2","g_stel","g_ck3"],"yt":"Warhammer 40,000: Dawn of War IV official trailer","store":"Warhammer 40,000: Dawn of War IV","fresh":true,"rank":2,"date":"2026-12-03","status":"coming","when":"3 Dec 2026 (delayed from 17 Sep); PC only per DLCompare","buzz":"Delayed once to polish."},
{"id":"g_pz2","w":"ai","t":"Planet Zoo 2","a":"Frontier Developments","y":"2026","form":"Simulation","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PC"],"tags":["zoo","management","British"],"hook":"Sequel to the wildlife reserve sim. PS5 version not verified.","syn":"Build and run a wildlife reserve.","why":"From a British studio you may already like.","best":"Calm evenings.","like":["g_pz","g_pc2","g_tc"],"yt":"Planet Zoo 2 official trailer","store":"Planet Zoo 2","fresh":true,"rank":3,"date":"2026-10-13","status":"out","when":"Out 13 Oct 2026 (PC Gamer calendar)","buzz":"Seen on the PC Gamer calendar."},
{"id":"g_rct3","w":"ai","t":"RollerCoaster Tycoon 3: Complete Edition","a":"Frontier","y":"2004","form":"Simulation","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["theme park","classic","PS Plus"],"hook":"A classic coaster builder on the PS Plus Premium catalogue.","syn":"Design parks and rides and keep guests happy.","why":"A way to try a classic via your subscription.","best":"Light management.","like":["g_pc2","g_pz","g_tc"],"psstore":"RollerCoaster Tycoon 3: Complete Edition PS5","yt":"RollerCoaster Tycoon 3: Complete Edition official trailer","store":"RollerCoaster Tycoon 3: Complete Edition","fresh":true,"rank":4,"date":"2026-11-17","status":"out","when":"Added to PS Plus Premium, Nov 2026","buzz":"Listed by Push Square in November additions."},
{"id":"g_dst2f","w":"sf","t":"Death Stranding 2: On the Beach (PS Plus)","a":"Kojima Productions","y":"2025","form":"Adventure","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["PS Plus","Kojima"],"hook":"Joins the PS Plus Extra catalogue.","syn":"See the main entry.","why":"The biggest PS5 sci-fi in the November additions.","best":"Deliberate play.","like":["g_det","g_hfw","g_me"],"psstore":"Death Stranding 2: On the Beach (PS Plus) PS5","yt":"Death Stranding 2: On the Beach (PS Plus) official trailer","store":"Death Stranding 2: On the Beach (PS Plus)","fresh":true,"rank":1,"date":"2026-11-17","status":"coming","when":"PS Plus catalogue from 17 Nov 2026","buzz":"Gematsu list."},
{"id":"g_ffr","w":"sf","t":"Final Fantasy Resonance","a":"Square Enix","y":"2026","form":"RPG","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5","PC"],"tags":["JRPG","HD-2D","remake"],"hook":"An HD-2D reimagining of Final Fantasy: Brave Exvius.","syn":"A classic-style party RPG with HD-2D visuals.","why":"A comfortable-pace RPG.","best":"JRPG evenings.","like":["g_bg3","g_clair","g_me"],"psstore":"Final Fantasy Resonance PS5","yt":"Final Fantasy Resonance official trailer","store":"Final Fantasy Resonance","fresh":true,"rank":2,"date":"2026-10-22","status":"out","when":"Out 22 Oct 2026","buzz":"Sephiroth revealed as a boss at State of Play."},
{"id":"g_keep","w":"sf","t":"Keeper","a":"Double Fine Productions","y":"2026","form":"Adventure","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["narrative","Double Fine","walking lighthouse"],"hook":"A sentient walking lighthouse and its bird companion explore a world.","syn":"A narrative adventure of discovery.","why":"Short, odd and distinctive.","best":"A calm evening.","like":["g_ci","g_ow","g_hike"],"psstore":"Keeper PS5","yt":"Keeper official trailer","store":"Keeper","fresh":true,"rank":3,"date":"2026-09-03","status":"out","when":"Out 3 Sep 2026 (PS5; Game Informer)","buzz":"Showcased at the Sept State of Play."},
{"id":"g_atomf","w":"sf","t":"Atomfall (PS Plus)","a":"Rebellion","y":"2025","form":"Adventure","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["British","PS Plus"],"hook":"British quarantine survival joins PS Plus.","syn":"See main entry.","why":"British and ideas-led.","best":"Open-ended play.","like":["g_atom","g_hfw","g_dst2"],"psstore":"Atomfall (PS Plus) PS5","yt":"Atomfall (PS Plus) official trailer","store":"Atomfall (PS Plus)","fresh":true,"rank":4,"date":"2026-11-17","status":"coming","when":"PS Plus catalogue from 17 Nov 2026","buzz":"Gematsu list."},
{"id":"g_dq3","w":"sf","t":"Dragon Quest III HD-2D Remake","a":"Square Enix","y":"2024","form":"RPG","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"on":["PS Plus"],"tags":["JRPG","HD-2D","PS Plus"],"hook":"The classic JRPG remade in HD-2D.","syn":"Assemble a party and set out to defeat the Archfiend.","why":"A comfort RPG.","best":"Easy chair play.","like":["g_ffr","g_bg3","g_clair"],"psstore":"Dragon Quest III HD-2D Remake PS5","yt":"Dragon Quest III HD-2D Remake official trailer","store":"Dragon Quest III HD-2D Remake","fresh":true,"rank":5,"date":"2026-11-17","status":"coming","when":"PS Plus catalogue from 17 Nov 2026","buzz":"On the Gematsu list."},
{"id":"g_osts","w":"sci","t":"Order of the Sinking Star","a":"Thekla Inc.","y":"2026","form":"Puzzle","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5","PC"],"tags":["Jonathan Blow","puzzle","narrative"],"crit":{"src":"OpenCritic","score":85},"hook":"Jonathan Blow's follow-up to The Witness.","syn":"A narrative puzzle adventure of huge puzzle sets.","why":"Same studio as The Witness.","best":"Slow thoughtful play.","like":["g_wit","g_obra","g_vf"],"psstore":"Order of the Sinking Star PS5","yt":"Order of the Sinking Star official trailer","store":"Order of the Sinking Star","fresh":true,"rank":1,"date":"2026-10-08","status":"out","when":"Out 8 Oct 2026 (PS5, PC, Switch 2)","buzz":"OpenCritic top critic average 85 (90% recommend)."},
{"id":"g_unc","w":"sci","t":"Uncanyon","a":"Graceful Decay","y":"2027","form":"Puzzle","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PS5"],"tags":["Annapurna","isometric","puzzle"],"hook":"Isometric puzzler that bends reality.","syn":"Sonia manipulates the environment to bend reality.","why":"Annapurna's next puzzler.","best":"Evening play.","like":["g_vf","g_coc","g_wit"],"psstore":"Uncanyon PS5","yt":"Uncanyon official trailer","store":"Uncanyon","fresh":true,"rank":2,"date":"2027-12-31","status":"coming","when":"2027 window on PS5 (Game Informer)","buzz":"Shown at the Sept State of Play."},
{"id":"g_lay","w":"sci","t":"Professor Layton and the New World of Steam","a":"Level-5","y":"2026","form":"Puzzle","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PC"],"tags":["puzzle","mystery"],"hook":"The Professor goes puzzling in America.","syn":"Brain teasers inside a mystery.","why":"Comfortable, clever.","best":"Short sessions.","like":["g_obra","g_wit","g_vf"],"yt":"Professor Layton and the New World of Steam official trailer","store":"Professor Layton and the New World of Steam","fresh":true,"rank":3,"date":"2026-12-10","status":"coming","when":"10 Dec 2026 (PC Gamer calendar); PS5 not verified","buzz":"On the PC Gamer calendar."},
{"id":"g_pp","w":"sci","t":"Petit Planet","a":"(not stated)","y":"2026","form":"Simulation","lvl":"Moderate","len":"Long","modes":["Single-player"],"platforms":["PC"],"tags":["cosy","sci-fi"],"hook":"Animal Crossing-style sci-fi cosy game.","syn":"A chibi sci-fi life sim.","why":"A cosy newcomer.","best":"Calm.","like":["g_sdv","g_dor","g_hike"],"yt":"Petit Planet official trailer","store":"Petit Planet","fresh":true,"rank":4,"date":"2026-12-04","status":"coming","when":"4 Dec 2026 (Epic; PC Gamer calendar)","buzz":"Seen on PC Gamer's list."},
{"id":"g_ens1","w":"lead","t":"Enshrouded 1.0","a":"Keen Games","y":"2026","form":"Co-op","lvl":"Moderate","len":"Long","modes":["Single-player","Co-op"],"platforms":["PS5","PC"],"tags":["early access to 1.0"],"hook":"Two years in early access, now at 1.0.","syn":"Co-op survival RPG for up to eight.","why":"A model early-access story.","best":"Co-op friends.","like":["g_ens","g_myc","g_hd2"],"psstore":"Enshrouded 1.0 PS5","yt":"Enshrouded 1.0 official trailer","store":"Enshrouded 1.0","fresh":true,"rank":1,"date":"2026-10-15","status":"out","when":"Out 15 Oct 2026 (PC, PS5)","buzz":"Xbox follows spring 2027."},
{"id":"g_myc2","w":"lead","t":"Mycopunk (PS5)","a":"Pigeons at Noon","y":"2026","form":"Co-op","lvl":"Moderate","len":"Long","modes":["Co-op","Online"],"platforms":["PS5","PC"],"on":["PS Plus"],"tags":["co-op","looter shooter"],"hook":"Four-player co-op looter shooter on PS5.","syn":"Blast fungal aliens with friends.","why":"A new console co-op arrival.","best":"Friends.","like":["g_myc","g_hd2","g_ens"],"psstore":"Mycopunk (PS5) PS5","yt":"Mycopunk (PS5) official trailer","store":"Mycopunk (PS5)","fresh":true,"rank":2,"date":"2026-10-20","status":"out","when":"Out 20 Oct 2026 (PS5); PS Plus Extra in Nov","buzz":"Also in PC early access."},
{"id":"g_trash","w":"lead","t":"Trash Day","a":"(not stated)","y":"2026","form":"Co-op","lvl":"Moderate","len":"Long","modes":["Co-op"],"platforms":["PC"],"tags":["physics","co-op"],"hook":"Physics co-op scavenging. PS5 not verified.","syn":"Scavenge as a team.","why":"Another small physics co-op.","best":"Friends.","like":["g_repo","g_itt","g_ens"],"yt":"Trash Day official trailer","store":"Trash Day","fresh":true,"rank":3,"date":"2026-10-13","status":"out","when":"Out 13 Oct 2026 (PC Gamer calendar)","buzz":"On the PC Gamer list."},
{"id":"g_arc","w":"lead","t":"Arctic Drive","a":"(not stated)","y":"2026","form":"Co-op","lvl":"Moderate","len":"Long","modes":["Co-op"],"platforms":["PC"],"tags":["survival","co-op"],"hook":"Co-op survival sim in a procedural Arctic. PS5 not verified.","syn":"Drive and survive together.","why":"A cosy co-op survival.","best":"Friends.","like":["g_ens","g_mc","g_myc"],"yt":"Arctic Drive official trailer","store":"Arctic Drive","fresh":true,"rank":4,"date":"2026-11-25","status":"coming","when":"25 Nov 2026 (PC)","buzz":"Calendar listing."},
{"id":"g_dumb","w":"lead","t":"Dumb Ways to Build","a":"(not stated)","y":"2026","form":"Co-op","lvl":"Moderate","len":"Long","modes":["Co-op"],"platforms":["PC"],"tags":["physics","co-op"],"hook":"Physics co-op construction and destruction. PS5 not verified.","syn":"Build and wreck with friends.","why":"A silly co-op.","best":"Friends.","like":["g_trash","g_itt","g_repo"],"yt":"Dumb Ways to Build official trailer","store":"Dumb Ways to Build","fresh":true,"rank":5,"date":"2026-09-10","status":"out","when":"Out 10 Sep 2026 (PC)","buzz":"Calendar listing."}],"links":[{"id":"gl_ai_rj","source":true,"w":"ai","kind":"site","rank":1,"t":"Raijin: highest-rated Steam games","a":"Raijin","url":"https://raijin.gg/charts/highest-rated-games","cad":"Chart, updated","hook":"Steam positive-review percentages for the top 100.","syn":"A ranked chart of Steam user review scores for popular games.","why":"Player scores over critics.","best":"Choosing a strategy game by player opinion."},
{"id":"gl_ai_bw","source":true,"w":"ai","kind":"site","rank":2,"t":"Football Manager 27 review","a":"But Why Tho","url":"https://butwhytho.net/2026/11/football-manager-27-review/","cad":"One-off review","hook":"A full critic review of this year's FM.","syn":"Covers new tactics, interface and the 3D match engine.","why":"Details before you buy.","best":"Football fans."},
{"id":"gl_ai_dl","source":true,"w":"ai","kind":"site","rank":3,"t":"This week's game launches","a":"DLCompare","url":"https://www.dlcompare.com/gaming-news/this-week-s-video-game-releases-november-2026-week-46","cad":"Weekly","hook":"A weekly list of new releases.","syn":"Dated releases across platforms.","why":"Keeps you current.","best":"A Monday scan."},
{"id":"gl_ai_pss","source":true,"w":"ai","kind":"site","rank":4,"t":"Satisfactory on PS5","a":"Push Square","url":"https://www.pushsquare.com/games/ps5/satisfactory","cad":"Game page","hook":"PS5 game page with release details.","syn":"Shows the console release and port details.","why":"Confirms a PS5 version exists.","best":"PS5 players."},
{"id":"gl_sf_sop","source":true,"w":"sf","kind":"site","rank":1,"t":"State of Play, September 2026","a":"Game Informer","url":"https://gameinformer.com/state-of-play/2026/09/03/everything-announced-at-the-september-2026-playstation-state-of-play","cad":"Per showcase","hook":"Everything announced at the September State of Play.","syn":"Lists upcoming PS5 games with dates.","why":"PlayStation-first news.","best":"Planning the next purchase."},
{"id":"gl_sf_gem","source":true,"w":"sf","kind":"site","rank":2,"t":"PS Plus Game Catalog, November 2026","a":"Gematsu","url":"https://www.gematsu.com/2026/11/playstation-plus-game-catalog-and-classics-catalog-lineup-for-november-2026-announced","cad":"Monthly","hook":"Which games join PS Plus Extra and Premium.","syn":"Dated additions including Death Stranding 2.","why":"Free-with-subscription picks.","best":"PS Plus members."},
{"id":"gl_sf_ps","source":true,"w":"sf","kind":"site","rank":3,"t":"PS Plus games, current month","a":"Push Square","url":"https://www.pushsquare.com/playstation-plus-games","cad":"Monthly","hook":"Tracks monthly PS Plus lineups.","syn":"A rolling list of Essential, Extra and Premium additions.","why":"A single place to check.","best":"PS Plus members."},
{"id":"gl_sf_vgc","source":true,"w":"sf","kind":"site","rank":4,"t":"Starfield comes to PS5","a":"Video Games Chronicle","url":"https://www.videogameschronicle.com/news/starfield-is-finally-coming-to-ps5-next-month-alongside-new-content-and-ps5-pro-support","cad":"One-off news","hook":"PS5 launch details for Starfield.","syn":"Date, price and contents.","why":"Settles a long-standing question.","best":"Space RPG fans."},
{"id":"gl_sci_oc","source":true,"w":"sci","kind":"site","rank":1,"t":"Order of the Sinking Star on OpenCritic","a":"OpenCritic","url":"https://opencritic.com/game/21501/order-of-the-sinking-star","cad":"Per game","hook":"Critic scores for the new puzzle game.","syn":"Shows the top critic average and recommendation rate.","why":"A quick quality check.","best":"Puzzle fans."},
{"id":"gl_sci_of","source":true,"w":"sci","kind":"site","rank":2,"t":"November 2026 Steam release calendar","a":"Out of Games","url":"https://outof.games/games/calendar/2026/november/?platform=steam","cad":"Monthly","hook":"A calendar of Steam releases.","syn":"Day-by-day lists with genres.","why":"Finding small puzzle games.","best":"Browsing."},
{"id":"gl_sci_pg","source":true,"w":"sci","kind":"site","rank":3,"t":"New PC games 2026","a":"PC Gamer","url":"https://www.pcgamer.com/games/new-pc-games-2026","cad":"Regularly updated","hook":"PC Gamer's release calendar.","syn":"A dated list of the year's games.","why":"Spot calm and clever releases.","best":"Planning."},
{"id":"gl_sci_rj","source":true,"w":"sci","kind":"site","rank":4,"t":"Raijin: highest-rated Steam games","a":"Raijin","url":"https://raijin.gg/charts/highest-rated-games","cad":"Chart","hook":"Player ratings for popular games.","syn":"A chart of review percentages.","why":"Player opinion first.","best":"Choosing."},
{"id":"gl_lead_gi","source":true,"w":"lead","kind":"site","rank":1,"t":"Enshrouded 1.0 announcement","a":"Game Informer","url":"https://gameinformer.com/2026/06/25/after-over-two-years-in-early-access-enshrouded-launches-into-10-this-october","cad":"One-off","hook":"The 1.0 launch after early access.","syn":"Details the 1.0 date and platforms.","why":"A case study.","best":"Following early access."},
{"id":"gl_lead_pg","source":true,"w":"lead","kind":"site","rank":2,"t":"November 2026 games","a":"PC Gamer","url":"https://pcgamer.com/games/november-games-2026","cad":"Monthly","hook":"PC Gamer's month-by-month guide.","syn":"Lists new releases and live-service updates.","why":"Shows what live games are updating.","best":"Trend watching."},
{"id":"gl_lead_ps","source":true,"w":"lead","kind":"site","rank":3,"t":"PS Plus games, current month","a":"Push Square","url":"https://www.pushsquare.com/playstation-plus-games","cad":"Monthly","hook":"Monthly subscription lineups.","syn":"Shows the subscription model in action.","why":"Subscriptions are changing how games are played.","best":"PS Plus members."},
{"id":"gl_lead_dl","source":true,"w":"lead","kind":"site","rank":4,"t":"This week's game launches","a":"DLCompare","url":"https://www.dlcompare.com/gaming-news/this-week-s-video-game-releases-november-2026-week-46","cad":"Weekly","hook":"A weekly list of new releases.","syn":"Dated releases across platforms.","why":"Spot trends in what launches.","best":"Weekly check."}]};
/* new & trending shelf, re-checked 16 Nov 2026 */
/* v34: the games Chris owns and is playing; golden in every sense */
try{ const mine=[
 {id:"g_gta6",w:"sf",t:"Grand Theft Auto VI",a:"Rockstar Games",y:"2026",form:"Open world",lvl:"Moderate",len:"Long",modes:["Single-player","Online"],platforms:["PS5","Xbox"],tags:["open world","crime","Leonida","Lucia & Jason"],
  hook:"Rockstar's return to Vice City and the wider state of Leonida, told through two partners in crime.",
  syn:"Lucia and Jason are drawn into a criminal conspiracy across Leonida, a satirical, sun-baked take on modern Florida built around Vice City. Thirteen years after GTA V, it arrived on PS5 and Xbox on 19 November 2026 to rave reviews.",
  why:"You own it and are playing it now: the benchmark for open worlds, with Rockstar's sharpest satire of social-media America.",
  best:"Long evenings and weekends; dip into the side activities when you want something lighter.",
  like:["g_cp","g_det","g_hfw"],psstore:"Grand Theft Auto VI PS5",yt:"Grand Theft Auto VI official trailer",store:"Grand Theft Auto VI"},
 {id:"g_007fl",w:"sf",t:"007 First Light",a:"IO Interactive",y:"2026",form:"Action adventure",lvl:"Moderate",len:"Medium",modes:["Single-player"],platforms:["PS5","Xbox","Switch 2","PC"],tags:["James Bond","stealth","spy thriller","origin story"],
  hook:"A young James Bond earns his licence to kill, from the makers of Hitman.",
  syn:"IO Interactive tells an original origin story for a 26-year-old Bond, mixing Hitman-style infiltration and improvisation with set-piece action, gadgets and chases. Released on 27 May 2026 and widely called the best Bond game since GoldenEye.",
  why:"You own it and are playing it: smart, stylish stealth that rewards planning as much as reflexes.",
  best:"A mission or two in an evening; replay levels to find new routes.",
  like:["g_det","g_cp","g_gta6"],psstore:"007 First Light PS5",yt:"007 First Light official trailer",store:"007 First Light"}];
 const at=GAMES.titles.findIndex(x=>x.w==="sf"); GAMES.titles.splice(at<0?0:at,0,...mine.filter(m=>!GAMES.titles.some(x=>x.id===m.id)));
 mine.forEach(m=>{ if(!OWNED_DEFAULT.includes(m.id)) OWNED_DEFAULT.push(m.id); }); }catch(e){}
/* v53: one Mycopunk, the PS5 entry */
try{ const i=GAMES.titles.findIndex(x=>x.id==="g_myc"),j=GAMES.titles.findIndex(x=>x.id==="g_myc2"); if(i>=0&&j>=0){ GAMES.titles[j].t="Mycopunk"; GAMES.titles.splice(i,1); GAMES.titles.forEach(x=>{ if(Array.isArray(x.like)) x.like=[...new Set(x.like.map(id=>id==="g_myc"?"g_myc2":id))].filter(id=>id!==x.id); }); } }catch(e){}
const FRESH_GAMES=[
 {
  "id": "g_fm27",
  "w": "ai",
  "t": "Football Manager 27",
  "a": "Sports Interactive",
  "y": "2026",
  "form": "Simulation",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player",
   "Online"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Mac"
  ],
  "tags": [
   "football",
   "management",
   "Sega"
  ],
  "hook": "This year's edition, on PS5, PC, Mac and mobile.",
  "syn": "You manage a club from the touchline and boardroom. New: Tactical Effectiveness, Transfer Deadline Day, Shuffle Draft.",
  "why": "The best bridge between leadership and football.",
  "best": "Tottenham or Newport County dreams.",
  "like": [
   "g_civ7",
   "g_cs2",
   "g_sat"
  ],
  "psstore": "Football Manager 27 PS5",
  "yt": "Football Manager 27 official trailer",
  "store": "Football Manager 27",
  "fresh": true,
  "rank": 1,
  "date": "2026-11-10",
  "status": "out",
  "when": "Out 10 Nov 2026",
  "buzz": "But Why Tho gave it 8.5; defending in the 3D engine is a weakness."
 },
 {
  "id": "g_pz2",
  "w": "ai",
  "t": "Planet Zoo 2",
  "a": "Frontier Developments",
  "y": "2026",
  "form": "Simulation",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PC"
  ],
  "tags": [
   "zoo",
   "management",
   "British"
  ],
  "hook": "Sequel to the wildlife reserve sim. PS5 version not verified.",
  "syn": "Build and run a wildlife reserve.",
  "why": "From a British studio you may already like.",
  "best": "Calm evenings.",
  "like": [
   "g_pz",
   "g_pc2",
   "g_tc"
  ],
  "yt": "Planet Zoo 2 official trailer",
  "store": "Planet Zoo 2",
  "fresh": true,
  "rank": 2,
  "date": "2026-10-13",
  "status": "out",
  "when": "Out 13 Oct 2026 (PC Gamer calendar)",
  "buzz": "Seen on the PC Gamer calendar.",
  "psstore": "Planet Zoo 2 PS5"
 },
 {
  "id": "g_el2",
  "w": "ai",
  "t": "Endless Legend 2",
  "a": "Amplitude",
  "y": "2026",
  "form": "Strategy",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "PC"
  ],
  "fresh": true,
  "rank": 3,
  "date": "2026-09-17",
  "psstore": "Endless Legend 2 PS5",
  "yt": "Endless Legend 2 official trailer",
  "store": "Endless Legend 2",
  "tags": [
   "4X",
   "strategy",
   "Hooded Horse"
  ],
  "hook": "Amplitude's sequel to the 4X strategy game.",
  "syn": "A turn-based fantasy 4X, published by Hooded Horse, up to 8 players online.",
  "why": "Deep strategy with a systems-thinking appeal.",
  "best": "Civilization fans.",
  "like": [
   "g_civ7",
   "g_civ6",
   "g_stel"
  ],
  "buzz": "Release listing on Push Square; no PS5 review seen.",
  "status": "out",
  "when": "Out 17 Sep 2026"
 },
 {
  "id": "g_tf",
  "w": "ai",
  "t": "Thronefall",
  "a": "Grizzly Games",
  "y": "2026",
  "form": "Strategy",
  "lvl": "Moderate",
  "len": "Short",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "Xbox",
   "Switch"
  ],
  "fresh": true,
  "rank": 4,
  "date": "2026-11-11",
  "psstore": "Thronefall PS5",
  "yt": "Thronefall official trailer",
  "store": "Thronefall",
  "tags": [
   "tower defence",
   "minimalist",
   "strategy"
  ],
  "hook": "A minimalist base-defence strategy game.",
  "syn": "Build and defend a kingdom across short night waves; published by Mythwright.",
  "why": "A compact strategy fix between long sims.",
  "best": "Short sessions.",
  "like": [
   "g_sts",
   "g_vs",
   "g_civ7"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 11 Nov 2026"
 },
 {
  "id": "g_swzc",
  "w": "ai",
  "t": "Star Wars Zero Company",
  "a": "Bit Reactor / Respawn Entertainment",
  "y": "2026",
  "form": "Strategy",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Xbox"
  ],
  "fresh": true,
  "rank": 5,
  "date": "2026-08-27",
  "psstore": "Star Wars Zero Company PS5",
  "yt": "Star Wars Zero Company official trailer",
  "store": "Star Wars Zero Company",
  "tags": [
   "tactics",
   "Star Wars",
   "squad"
  ],
  "hook": "A squad tactics game set in the Star Wars universe.",
  "syn": "Turn-based tactical strategy from Bit Reactor with Respawn, $59.99 / £49.99 on PS5.",
  "why": "Management-style tactics in a familiar universe.",
  "best": "XCOM fans.",
  "like": [
   "g_civ7",
   "g_sat"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 27 Aug 2026"
 },
 {
  "id": "g_keep",
  "w": "sf",
  "t": "Keeper",
  "a": "Double Fine",
  "y": "2026",
  "form": "Adventure",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "Xbox"
  ],
  "tags": [
   "narrative",
   "Double Fine",
   "walking lighthouse"
  ],
  "hook": "A sentient walking lighthouse and its bird companion explore a world.",
  "syn": "A narrative adventure of discovery.",
  "why": "Short, odd and distinctive.",
  "best": "A calm evening.",
  "like": [
   "g_ci",
   "g_ow",
   "g_hike"
  ],
  "psstore": "Keeper PS5",
  "yt": "Keeper official trailer",
  "store": "Keeper",
  "fresh": true,
  "rank": 1,
  "date": "2026-09-03",
  "status": "out",
  "when": "Out 3 Sep 2026 (PS5; Game Informer)",
  "buzz": "Showcased at the Sept State of Play."
 },
 {
  "id": "g_cr",
  "w": "sf",
  "t": "Control Resonant",
  "a": "Remedy",
  "y": "2026",
  "form": "Action adventure",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Xbox"
  ],
  "fresh": true,
  "rank": 2,
  "date": "2026-09-24",
  "psstore": "Control Resonant PS5",
  "yt": "Control Resonant official trailer",
  "store": "Control Resonant",
  "tags": [
   "supernatural",
   "third-person",
   "Remedy"
  ],
  "hook": "Remedy's new Control game.",
  "syn": "A single-player third-person action adventure from Remedy, in the Control series.",
  "why": "Weird, atmospheric sci-fi-flavoured storytelling.",
  "best": "Control and Alan Wake fans.",
  "like": [
   "g_dst2",
   "g_clair",
   "g_atom"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 24 Sep 2026"
 },
 {
  "id": "g_apt",
  "w": "sf",
  "t": "Resonance: A Plague Tale Legacy",
  "a": "Asobo Studio",
  "y": "2026",
  "form": "Action adventure",
  "lvl": "Moderate",
  "len": "Medium",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Xbox"
  ],
  "fresh": true,
  "rank": 3,
  "date": "2026-08-27",
  "psstore": "Resonance: A Plague Tale Legacy PS5",
  "yt": "Resonance: A Plague Tale Legacy official trailer",
  "store": "Resonance: A Plague Tale Legacy",
  "tags": [
   "narrative",
   "stealth",
   "historical"
  ],
  "hook": "A new story in the A Plague Tale series.",
  "syn": "Single-player third-person action adventure from Asobo Studio.",
  "why": "Strong story-led play.",
  "best": "Story fans.",
  "like": [
   "g_hfw",
   "g_clair",
   "g_det"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 27 Aug 2026"
 },
 {
  "id": "g_wol",
  "w": "sf",
  "t": "Marvel's Wolverine",
  "a": "Insomniac Games",
  "y": "2026",
  "form": "Action adventure",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5"
  ],
  "fresh": true,
  "rank": 4,
  "date": "2026-09-15",
  "psstore": "Marvel's Wolverine PS5",
  "yt": "Marvel's Wolverine official trailer",
  "store": "Marvel's Wolverine",
  "tags": [
   "superhero",
   "PS5 exclusive",
   "Insomniac"
  ],
  "hook": "Insomniac's PS5-exclusive Wolverine game.",
  "syn": "A single-player third-person action adventure, console exclusive.",
  "why": "The big first-party PS5 story game of the autumn.",
  "best": "PS5 owners.",
  "like": [
   "g_hfw",
   "g_dst2",
   "g_clair"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 15 Sep 2026"
 },
 {
  "id": "g_ffr",
  "w": "sf",
  "t": "Final Fantasy Resonance",
  "a": "Square Enix / Lancarse",
  "y": "2026",
  "form": "RPG",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Xbox",
   "Switch",
   "Switch 2"
  ],
  "tags": [
   "JRPG",
   "HD-2D",
   "remake"
  ],
  "hook": "An HD-2D reimagining of Final Fantasy: Brave Exvius.",
  "syn": "A classic-style party RPG with HD-2D visuals.",
  "why": "A comfortable-pace RPG.",
  "best": "JRPG evenings.",
  "like": [
   "g_bg3",
   "g_clair",
   "g_me"
  ],
  "psstore": "Final Fantasy Resonance PS5",
  "yt": "Final Fantasy Resonance official trailer",
  "store": "Final Fantasy Resonance",
  "fresh": true,
  "rank": 5,
  "date": "2026-10-22",
  "status": "out",
  "when": "Out 22 Oct 2026",
  "buzz": "Sephiroth revealed as a boss at State of Play."
 },
 {
  "id": "g_m39",
  "w": "sf",
  "t": "Metro 2039",
  "a": "4A Games",
  "y": "2027",
  "form": "Shooter",
  "lvl": "Moderate",
  "len": "Medium",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5"
  ],
  "fresh": true,
  "rank": 6,
  "date": "2027-02-04",
  "psstore": "Metro 2039 PS5",
  "yt": "Metro 2039 official trailer",
  "store": "Metro 2039",
  "tags": [
   "post-apocalyptic",
   "FPS",
   "Deep Silver"
  ],
  "hook": "The next Metro, from 4A Games.",
  "syn": "A single-player first-person shooter published by Deep Silver, due 4 February 2027.",
  "why": "Moody post-apocalyptic storytelling.",
  "best": "Metro Redux fans.",
  "like": [
   "g_mr",
   "g_atom",
   "g_cp"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "coming",
  "when": "Coming 4 Feb 2027"
 },
 {
  "id": "g_osts",
  "w": "sci",
  "t": "Order of the Sinking Star",
  "a": "Thekla Inc.",
  "y": "2026",
  "form": "Puzzle",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "PC"
  ],
  "tags": [
   "Jonathan Blow",
   "puzzle",
   "narrative"
  ],
  "crit": {
   "src": "OpenCritic",
   "score": 85
  },
  "hook": "Jonathan Blow's follow-up to The Witness.",
  "syn": "A narrative puzzle adventure of huge puzzle sets.",
  "why": "Same studio as The Witness.",
  "best": "Slow thoughtful play.",
  "like": [
   "g_wit",
   "g_obra",
   "g_vf"
  ],
  "psstore": "Order of the Sinking Star PS5",
  "yt": "Order of the Sinking Star official trailer",
  "store": "Order of the Sinking Star",
  "fresh": true,
  "rank": 1,
  "date": "2026-10-08",
  "status": "out",
  "when": "Out 8 Oct 2026 (PS5, PC, Switch 2)",
  "buzz": "OpenCritic top critic average 85 (90% recommend)."
 },
 {
  "id": "g_lay",
  "w": "sci",
  "t": "Professor Layton and the New World of Steam",
  "a": "Level-5",
  "y": "2026",
  "form": "Puzzle",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "Switch",
   "Switch 2",
   "PC"
  ],
  "tags": [
   "puzzle",
   "mystery"
  ],
  "hook": "The Professor goes puzzling in America.",
  "syn": "Brain teasers inside a mystery.",
  "why": "Comfortable, clever.",
  "best": "Short sessions.",
  "like": [
   "g_obra",
   "g_wit",
   "g_vf"
  ],
  "yt": "Professor Layton and the New World of Steam official trailer",
  "store": "Professor Layton and the New World of Steam",
  "fresh": true,
  "rank": 2,
  "date": "2026-12-10",
  "status": "coming",
  "when": "10 Dec 2026 (PC Gamer calendar); PS5 not verified",
  "buzz": "On the PC Gamer calendar.",
  "psstore": "Professor Layton and the New World of Steam PS5"
 },
 {
  "id": "g_ea2",
  "w": "sci",
  "t": "Escape Academy 2: Back 2 School",
  "a": "Coin Crew Games",
  "y": "2026",
  "form": "Puzzle",
  "lvl": "Moderate",
  "len": "Medium",
  "modes": [
   "Single-player",
   "Co-op"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Xbox"
  ],
  "fresh": true,
  "rank": 3,
  "date": "2026-11-05",
  "psstore": "Escape Academy 2: Back 2 School PS5",
  "yt": "Escape Academy 2: Back 2 School official trailer",
  "store": "Escape Academy 2: Back 2 School",
  "tags": [
   "escape room",
   "puzzle",
   "co-op"
  ],
  "hook": "Coin Crew's escape-room sequel.",
  "syn": "Published by iam8bit; $29.99.",
  "why": "Puzzle-solving with a friend.",
  "best": "Two players.",
  "like": [
   "g_itt",
   "g_tp2",
   "g_unp"
  ],
  "buzz": "Listed on outof.games and Push Square.",
  "status": "out",
  "when": "Out 5 Nov 2026"
 },
 {
  "id": "g_toem2",
  "w": "sci",
  "t": "Toem 2",
  "a": "Something We Made",
  "y": "2026",
  "form": "Adventure puzzle",
  "lvl": "Moderate",
  "len": "Short",
  "modes": [
   "Single-player"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Switch",
   "Switch 2"
  ],
  "fresh": true,
  "rank": 4,
  "date": "2026-09-29",
  "psstore": "Toem 2 PS5",
  "yt": "Toem 2 official trailer",
  "store": "Toem 2",
  "tags": [
   "photography",
   "cosy",
   "puzzle"
  ],
  "hook": "The photography adventure returns.",
  "syn": "A cosy adventure puzzle game.",
  "why": "Charming and thoughtful.",
  "best": "Relaxed evenings.",
  "like": [
   "g_hike",
   "g_unp",
   "g_coc"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 29 Sep 2026"
 },
 {
  "id": "g_myc2",
  "w": "lead",
  "t": "Mycopunk (PS5)",
  "a": "Pigeons At Play",
  "y": "2026",
  "form": "Co-op",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Co-op"
  ],
  "platforms": [
   "PS5",
   "PC"
  ],
  "on": [
   "PS Plus"
  ],
  "tags": [
   "co-op",
   "looter shooter"
  ],
  "hook": "Four-player co-op looter shooter on PS5.",
  "syn": "Blast fungal aliens with friends.",
  "why": "A new console co-op arrival.",
  "best": "Friends.",
  "like": [
   "g_myc",
   "g_hd2",
   "g_ens"
  ],
  "psstore": "Mycopunk (PS5) PS5",
  "yt": "Mycopunk (PS5) official trailer",
  "store": "Mycopunk (PS5)",
  "fresh": true,
  "rank": 1,
  "date": "2026-10-20",
  "status": "out",
  "when": "Out 20 Oct 2026 (PS5); PS Plus Extra in Nov",
  "buzz": "Also on PS Plus Extra."
 },
 {
  "id": "g_pk",
  "w": "lead",
  "t": "Peak: Console Edition",
  "a": "Aggro Crab / Landfall",
  "y": "2026",
  "form": "Co-op",
  "lvl": "Moderate",
  "len": "Short",
  "modes": [
   "Co-op"
  ],
  "platforms": [
   "PS5"
  ],
  "fresh": true,
  "rank": 2,
  "date": "2026-10-22",
  "psstore": "Peak: Console Edition PS5",
  "yt": "Peak: Console Edition official trailer",
  "store": "Peak: Console Edition",
  "tags": [
   "climbing",
   "co-op",
   "4 players"
  ],
  "hook": "The co-op climbing game on PS5.",
  "syn": "Up to 4 online players; $9.99 / £8.99.",
  "why": "A silly co-op that makes good stories.",
  "best": "Friends.",
  "like": [
   "g_itt",
   "g_repo",
   "g_vs"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 22 Oct 2026"
 },
 {
  "id": "g_afe2",
  "w": "lead",
  "t": "Aliens: Fireteam Elite 2",
  "a": "Cold Iron Studios",
  "y": "2026",
  "form": "Co-op",
  "lvl": "Moderate",
  "len": "Long",
  "modes": [
   "Co-op"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Xbox",
   "Switch 2"
  ],
  "fresh": true,
  "rank": 3,
  "date": "2026-08-25",
  "psstore": "Aliens: Fireteam Elite 2 PS5",
  "yt": "Aliens: Fireteam Elite 2 official trailer",
  "store": "Aliens: Fireteam Elite 2",
  "tags": [
   "shooter",
   "3-player",
   "Aliens"
  ],
  "hook": "Co-op shooter against xenomorphs.",
  "syn": "Sequel from Cold Iron Studios, published by Daybreak.",
  "why": "A solid co-op shooter in a known universe.",
  "best": "Friends, sci-fi fans.",
  "like": [
   "g_hd2",
   "g_ens",
   "g_repo"
  ],
  "buzz": "Push Square has a review.",
  "status": "out",
  "when": "Out 25 Aug 2026"
 },
 {
  "id": "g_md2",
  "w": "lead",
  "t": "Minecraft Dungeons 2",
  "a": "Mojang",
  "y": "2026",
  "form": "Co-op",
  "lvl": "Moderate",
  "len": "Medium",
  "modes": [
   "Co-op"
  ],
  "platforms": [
   "PS5",
   "PC",
   "Xbox",
   "Switch",
   "Switch 2"
  ],
  "fresh": true,
  "rank": 4,
  "date": "2026-09-29",
  "psstore": "Minecraft Dungeons 2 PS5",
  "yt": "Minecraft Dungeons 2 official trailer",
  "store": "Minecraft Dungeons 2",
  "tags": [
   "dungeon crawler",
   "co-op",
   "Minecraft"
  ],
  "hook": "Mojang's dungeon crawler sequel.",
  "syn": "An RPG from Mojang.",
  "why": "Easy co-op for any group.",
  "best": "Family and friends.",
  "like": [
   "g_mc",
   "g_hd2",
   "g_vs"
  ],
  "buzz": "Release listing on Push Square.",
  "status": "out",
  "when": "Out 29 Sep 2026"
 }
];

;try{ const k=FRESH_GAMES.findIndex(x=>x.id==="g_myc2"); if(k>=0&&GAMES.titles.some(x=>x.id==="g_myc")) FRESH_GAMES.splice(k,1); }catch(e){}
;try{ if(Array.isArray(FRESH_GAMES)&&FRESH_GAMES.length) GAMES.fresh=FRESH_GAMES; }catch(e){}


/* ---- Games Room dimension: choose the collection before it is prepared (16 Nov 2026) ---- */
if(DIM==="games"&&typeof GAMES==="object"&&GAMES){
  BOOKS.length=0; SERIES.length=0;
  Object.assign(KINDS,{radio:{label:"Radio show",short:"RADIO",col:"#b5402a",cta:"Listen to the show"},streaming:{label:"Live stream",short:"LIVE",col:"#7b2fbf",cta:"Watch live"},twitch:{label:"Live stream",short:"LIVE",col:"#7b2fbf",cta:"Watch live"}});
  const titles=(GAMES.titles||[]).map(m=>Object.assign({},m)),fresh=(GAMES.fresh||[]).map(m=>Object.assign({},m)),links=(GAMES.links||[]).map(m=>Object.assign({},m));
  titles.concat(fresh).forEach(b=>{ b.screen=true; b.game=true; b.lvl=["Light","Moderate","Demanding"].includes(b.lvl)?b.lvl:"Moderate"; b.len=["Short","Medium","Long"].includes(b.len)?b.len:"Medium"; b.form=b.form||"Game"; b.store=b.store||""; b.watch=b.store||b.psstore||b.t;
    b.modes=Array.isArray(b.modes)?b.modes:[]; b.platforms=Array.isArray(b.platforms)?b.platforms:[]; b.score=ourScore(b); b.tags=b.tags||[]; b.like=b.like||[]; b.a=b.a||""; });
  titles.sort((x,y)=>(y.score==null?-1:y.score)-(x.score==null?-1:x.score));   // default shelf order: player-weighted score
  links.forEach(b=>{ if(!KINDS[b.kind]) b.kind="site"; b.tags=b.tags||[]; b.like=b.like||[]; });
  titles.concat(fresh,links).forEach(b=>BOOKS.push(b));
  Object.assign(WINGS.ai,{name:"Strategy & systems",short:"STRATEGY",color:"#2fbf71",palette:["#0d2a1c","#e2efe6","#14532d","#141c18","#1f8a52","#1e2622","#0f3d26","#cfeedd","#18261e","#2fa865","#0f1612","#246b45"]});
  Object.assign(WINGS.sf,{name:"Story worlds",short:"STORY",color:"#8b5cf6",palette:["#1e1238","#ebe4f7","#3b1f7a","#17141f","#6d3fd6","#221c2e","#2a1757","#ddd0f7","#1f1830","#7c4dea","#120f18","#4c2a9a"]});
  Object.assign(WINGS.sci,{name:"Unwind & puzzle",short:"UNWIND",color:"#38bdf8",palette:["#0b2a3a","#e2f2f9","#0e4a66","#121c22","#1f86b8","#1a2429","#0d3a52","#cdeefb","#16242c","#2ea6dd","#0e161b","#1b5f80"]});
  Object.assign(WINGS.lead,{name:"New forms",short:"NEW FORMS",color:"#ff6a1a",palette:["#3a1806","#f7e7dc","#7a2e08","#1f1610","#d4520f","#28201a","#5a2408","#fbd8c2","#2b1d14","#ee6015","#18110c","#9a3c0c"]});
}

