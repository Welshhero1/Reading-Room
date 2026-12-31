/* ==================================================================
   Which group an item belongs to in the galaxy (31 Dec 2026, REQ-242, REQ-243). Rules only: no 3D and no page code (tests/groups.spec.js).
   A spiral arm is one bookcase. Its groups (star systems) belong to that bookcase alone, so an item can only join a group on its own arm.
   Many items were given a group by hand (03c-groups-data.js). Everything else, such as weekly books and
   anything the owner adds, is placed here from its own words, and beside others by the same maker.
   ================================================================== */
const GROUP_WORDS={
  /* Books: Science Fiction */
  f_ai:/\b(ai|a\.i\.|artificial (intelligence|minds?)|robots?|androids?|machines?|sentient|uploads?|cyborgs?)\b/g,
  f_space:/\b(space opera|far futures?|interstellar|galact\w+|galaxy|empires?|starships?|spaceships?|generation ship|fleets?|space)\b/g,
  f_contact:/\b(aliens?|first contact|extraterrestrials?|colony|colonists?|planets?|strange|tentacles?|clones?|worlds?)\b/g,
  f_dark:/\b(dystopi\w+|cyberpunk|surveillance|totalitarian|post-?apocaly\w+|pandemic|collapse|plague|survivors?|satire|near future|climate|virtual reality)\b/g,
  /* Books: Artificial Intelligence */
  n_howai:/\b(machine learning|deep learning|neural networks?|transformers?|maths|mathematics|algorithms?|history of (ai|computing)|how (it|ai|they) works?|foundations?|statistics|intuition)\b/g,
  n_build:/\b(agents?|agentic|multi-?agent|rag|mcp|a2a|langchain|langgraph|llm apps?|prompt\w*|build\w*|hands-on|from scratch|coding|engineering|production)\b/g,
  n_risk:/\b(superintelligen\w+|agi|alignment|safety|risks?|existential|singularity|future|outsmart|outthink)\b/g,
  n_power:/\b(power|society|big tech|labs?|politics|democracy|econom\w+|ethics|bias|inequality|climate|data cent(re|er)s?|regulation|surveillance|industry|reportage|class)\b/g,
  n_work:/\b(work\w*|jobs?|careers?|business|firms?|strategy|productivity|adoption|practical|judgement|education|alongside)\b/g,
  /* Books: Leadership & DevOps */
  n_eng:/\b(devops|sre|reliability|platforms?|delivery|software|engineering|incidents?|deploy\w*|cloud|architecture|agile|lean|flow|coding|mcp)\b/g,
  n_lead:/\b(leaders?|leadership|managers?|managing|management|teams?|culture|organi[sz]ations?|directors?|change|transformations?|facilitation|hiring|strategy)\b/g,
  n_self:/\b(habits?|influence|persuasion|negotiat\w+|motivation|productivity|focus|feedback|conversations?|effective\w*|mindset|decisions?|careers?)\b/g,
  l_ai:/\b(ai (at work|strategy|adoption|transformation|leaders?|organi[sz]ations?)|genai adoption|co-?intelligence|operating models?|future of work|competing with ai|ai-powered)\b/g,
  /* Books: Science */
  n_mind:/\b(minds?|brains?|conscious\w*|neuroscien\w+|psycholog\w+|sleep\w*|dreams?|senses|memory|thinking|perception|body|running|exercise|health)\b/g,
  n_life:/\b(life|biolog\w+|cells?|evolution\w*|genes?|genetics?|genom\w+|ecolog\w+|species|animals?|plants?|fungi|forests?|oceans?|earth|nature|climate|dna)\b/g,
  n_cosmos:/\b(cosmos|cosmolog\w+|universe|physics|physicist|quantum|space-time|spacetime|time|black holes?|relativity|particles?|stars?|astronom\w+|gravity)\b/g,
  n_story:/\b(maths|mathematic\w*|probability|statistics|modelling|history|histories|stories|evidence|scepticism|sceptical|scientific method|logic|paradoxes|big history|adventures?|curiosity|experiments?)\b/g,
  /* Music: Focus & work */
  m_piano:/\b(pianos?|pianist|neo-?classical|modern classical|classical|minimalis\w+|strings)\b/g,
  m_scores:/\b(scores?|soundtracks?|film music|cinema\w*|games?)\b/g,
  m_ambient:/\b(ambient|drones?|electronic\w*|synths?|post-?rock|atmospher\w+|psychedelic|experimental|progressive|soundscapes?)\b/g,
  m_trios:/\b(trios?|duos?|duets?|jazz|kora|acoustic guitars?|quartets?)\b/g,
  /* Music: Anthems */
  m_piano_pop:/\b(pianos?|piano-led|ballads?|heartfelt|tender|emotional\w*|big choruses)\b/g,
  m_stadium:/\b(stadiums?|arenas?|anthem\w*|soaring|rousing|epic|festival)\b/g,
  m_northern:/\b(gentle|warm\w*|wistful|acoustic|folk\w*|reflective|quiet|rainy|melanchol\w+|singer-songwriter|harmon\w+|songwriter)\b/g,
  m_swagger:/\b(synths?|swagger|guitars?|loud|dance|strut|glam|80s|post-?punk|riffs?|rock|noise|new wave)\b/g,
  /* Music: Around the world */
  m_africa:/\b(africa\w*|mali\w*|tuareg|desert[- ]blues|afrobeat\w*|afropop|senegal\w*|dakar|nigeria\w*|lagos|bamako|ethiopia\w*|congo\w*|ghana\w*|zimbabwe\w*|south african)\b/g,
  m_latin:/\b(latin|cuba\w*|bossa|brazil\w*|samba|fado|portug\w+|morna|cape verde|tango|argentin\w+|salsa|spanish|flamenco|cumbia|colombia\w*|mexic\w+|son)\b/g,
  m_east:/\b(ragas?|india\w*|sitar|qawwali|pakistan\w*|arab\w*|oud|egypt\w*|algeria\w*|rai|leban\w+|persia\w*|turk\w+|iran\w*|sufi)\b/g,
  m_globalpop:/\b(pop|k-?pop|j-?pop|japan\w*|tokyo|korea\w*|seoul|belgi\w+|brussels|french|reggaeton|synths?|electronic\w*|german\w*)\b/g,
  /* Music: Celtic sessions */
  m_irish:/\b(trad|traditional|sessions?|reels?|jigs?|bouzouki|fiddles?|pipes|uilleann|tunes)\b/g,
  m_reimagined:/\b(modern|contemporary|drones?|chamber|punk|songs?|harmon\w+|experimental|reimagin\w+|dark|new|folk)\b/g,
  m_scots:/\b(scot\w+|gaelic|highlands?|hebrid\w+|bagpipes?|glasgow|edinburgh|skye|shetland|orkney)\b/g,
  m_welsh:/\b(wales|welsh|cymr\w+|harps?|harpist|cardiff|eisteddfod)\b/g,
  /* Screening: Films */
  sx_film_space:/\b(space\w*|planets?|astronauts?|interstellar|galax\w+|aliens?|mars|moon|far future|voyages?)\b/g,
  sx_film_mind:/\b(ai|robots?|machines?|memor\w+|dreams?|minds?|illusions?|time travel|the future|reality|simulation|fantasy|magic\w*|wizards?|virtual)\b/g,
  sx_film_crime:/\b(crimes?|heists?|murders?|detectives?|noir|spy|spies|kidnap\w*|con|gangsters?|thrillers?|capers?|mystery|whodunn?it)\b/g,
  sx_film_hist:/\b(war|history|historical|biograph\w+|biopic|true story|drama|period|family|ageing|grief|scientist|century)\b/g,
  /* Screening: Series */
  sx_ser_crime:/\b(crimes?|drugs?|dynast\w+|spy|spies|espionage|police|murders?|detectives?|cover-?ups?|politic\w+|thriller|conspirac\w+)\b/g,
  sx_ser_tech:/\b(tech\w*|hackers?|start-?ups?|silicon|computers?|office|work\w*|quantum|deepfakes?|ai|programm(ers?|ing)|company)\b/g,
  sx_ser_scifi:/\b(sci-?fi|science fiction|space\w*|galact\w+|empires?|rebel\w*|alternate history|alternative history|androids?|future|planets?|soviet space programme)\b/g,
  sx_ser_strange:/\b(fantasy|magic\w*|wizards?|strange|myster\w+|island|stranded|silos?|parallel|steampunk|supernatural|quests?|myth\w*|worlds?)\b/g,
  /* Screening: Documentaries & true stories */
  sx_doc_nature:/\b(nature|natural|wildlife|oceans?|animals?|planet|earth|dinosaurs?|bears?|octopus\w*|forests?|climate|species)\b/g,
  sx_doc_sport:/\b(sports?|race|racing|runners?|running|marathon|football\w*|basketball|climb\w*|mountain\w*|k2|everest|champions?|formula 1|f1|athletes?|endurance|cycling|boxing)\b/g,
  sx_doc_ideas:/\b(science|scientists?|ai|artificial intelligence|cosmos|universe|mathematic\w+|technology|ideas|physics|explainer|deepmind|internet|social media)\b/g,
  sx_doc_true:/\b(true stor(y|ies)|portraits?|artists?|survivors?|convict\w*|crimes?|biograph\w+|music\w*|lives|justice|family)\b/g,
  /* Screening: New forms */
  sx_new_live:/\b(live|fights?|match(es)?|events?|awards|ceremony|streamed live|concerts?)\b/g,
  sx_new_creator:/\b(youtube\w*|creators?|channels?|explain\w*|explainers?|videos?|tutorials?|curious)\b/g,
  sx_new_pocket:/\b(vertical|micro-?dramas?|minutes?|podcasts?|phone|short-form|episodes of)\b/g,
  sx_new_global:/\b(korean?|japan\w*|anime|k-?pop|interactive|choose|cyberpunk|international|hand-drawn|subtitl\w+)\b/g,
  /* Games: Strategy & systems */
  gx_grand_strategy:/\b(grand strategy|4x|turn-based|empires?|civili[sz]ation|dynast\w+|medieval|diplomacy|galactic|history)\b/g,
  gx_builders:/\b(cit(y|ies)|colon(y|ies)|factor(y|ies)|build\w*|roads?|production|settlements?|automation|engineering|logistics|roman|province)\b/g,
  gx_management:/\b(manag\w+|parks?|zoos?|university|football|club|business|hospital|tycoon|theme)\b/g,
  gx_tactics:/\b(tactic\w*|squads?|arm(y|ies)|battles?|defen[cs]e|waves?|towers?|command|soldiers|real-time strategy|rts)\b/g,
  /* Games: Story worlds */
  gx_open_worlds:/\b(open[- ]worlds?|roam|explor\w+|sprawling|freely|vast|planets?|sandbox)\b/g,
  gx_rpg_choices:/\b(rpgs?|role-?playing|party|choices?|decisions?|dialogue|companions|fantasy|dragons?|vampires?|classes)\b/g,
  gx_minds_mysteries:/\b(memor(y|ies)|minds?|myster\w+|coming-of-age|teenage|friends|thoughtful|meaning|philosoph\w+|dreams?|machines?|secrets?|soundtrack|narrative)\b/g,
  gx_cinematic:/\b(cinematic|action|spy|spies|superhero\w*|plague|post-?apocaly\w+|horror|stealth|adventure|journey|dark|thriller|combat)\b/g,
  /* Games: Unwind & puzzle */
  gx_cosy:/\b(cosy|cozy|gentle|farm\w*|tiles?|relax\w*|calm|quiet|unpack\w*|hik(e|ing)|garden\w*|shop|decorat\w+|slow)\b/g,
  gx_mind_puzzles:/\b(puzzles?|perspective|mind-bending|lines|nested|rooms|clever|logic|first-person puzzle|impossible)\b/g,
  gx_deduction:/\b(deduction|detectives?|riddles?|brain-?teasers?|escape rooms?|clues?|investigat\w+|whodunn?it|solve|case)\b/g,
  gx_arcade_decks:/\b(decks?|cards?|rogue\w*|arcade|platform(er|ing)|tetris|blocks|goose|runs|score|poker|rhythm)\b/g,
  /* Games: New forms */
  gx_player_made:/\b(player-made|user-made|players (build|make|create)|creat(e|or|ors)|platform|islands?|blocks|minecraft|roblox)\b/g,
  gx_survival_craft:/\b(surviv\w+|craft\w*|gather|settle|life sim\w*|valleys?|caves?|fungal|viking|base-building)\b/g,
  gx_friend_chaos:/\b(co-?op|couch|party|friends|chaos|physics|laughter|together|hilarious|two-player)\b/g,
  gx_live_loot:/\b(live service|loot|shooters?|squads?|seasons?|updates|extraction|battle royale|online|wars?|multiplayer)\b/g,
  gx_interactive:/\b(interactive (stor(y|ies)|series|drama|films?)|episodes?|episodic|visual novel|superheroes|superhero|choices)\b/g};
/* Where an item goes when its words say nothing: the broadest group on that bookcase. */
const GROUP_USUAL={books:{ai:"n_power",sf:"f_space",sci:"n_story",lead:"n_lead"},music:{ai:"m_piano",sf:"m_stadium",sci:"m_globalpop",lead:"m_irish"},
  screen:{ai:"sx_film_hist",sf:"sx_ser_strange",sci:"sx_doc_true",lead:"sx_new_creator"},games:{ai:"gx_builders",sf:"gx_cinematic",sci:"gx_cosy",lead:"gx_player_made"}};
const groupMaker=a=>String(a||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").split(/,|&|\band\b|\bwith\b|\btranslated\b/)[0].replace(/[^a-z0-9 ]/g,"").trim();
/* The groups by the same maker on each bookcase, from the ones placed by hand: {"w|maker":{group:n}}. */
function groupMakers(items,systems,tags){ const arm={},out={}; systems.forEach(s=>{ arm[s.key]=s.arm; });
  items.forEach(b=>{ const T=tags[b.id],k=groupMaker(b.a); if(!T||!k||arm[T.sys]!==b.w) return; const o=out[b.w+"|"+k]=out[b.w+"|"+k]||{}; o[T.sys]=(o[T.sys]||0)+1; }); return out; }
/* The item's group and up to two related ones, as keys; the first is always on the item's own bookcase. */
function groupsOf(b,systems,tags,makers,room){ const tid=[b.id].concat((b.vols||[]).map(v=>v.id)).find(id=>Object.hasOwn(tags,id)),T=tid?tags[tid]:null,arm={}; systems.forEach(s=>{ arm[s.key]=s.arm; });
  const also=T?[T.sys].concat(T.also||[]).filter(k=>k in arm):[];
  if(T&&arm[T.sys]===b.w) return [...new Set(also)];
  const own=systems.filter(s=>s.arm===b.w).map(s=>s.key); if(!own.length) return also.length?also:[systems[0].key];
  const low=x=>String(x||"").toLowerCase(),hits=(k,x)=>new Set(low(x).match(GROUP_WORDS[k]||/$^/g)||[]).size,mk=(makers||{})[b.w+"|"+groupMaker(b.a)]||{};
  const made=room==="screen"||room==="games"?2:4;   /* an author or artist says more about a group than a director or studio does */
  const score=k=>hits(k,b.t+" "+(b.sub||""))*2+hits(k,(b.tags||[]).join(" , "))*3+hits(k,b.hook)*1.5+hits(k,b.syn)*.5+(mk[k]?made:0)+(also.includes(k)?3:0);
  const ranked=own.map(k=>({k,s:score(k)})).filter(x=>x.s>0).sort((x,y)=>y.s-x.s),first=ranked.length?ranked[0].k:((GROUP_USUAL[room]||{})[b.w]||own[0]);
  return [...new Set([first].concat(also,ranked.length>1&&ranked[1].s>=ranked[0].s*.6?[ranked[1].k]:[]))].slice(0,3); }
/* What a search for a group finds (REQ-244): every word typed begins a word of the group's name ("cosmos", "sleep brain"). Three letters or more. */
function groupMatches(name,q){ const low=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(Boolean),W=low(name),Q=low(q);
  return Q.join("").length>2&&Q.every(x=>W.some(w=>w.startsWith(x))); }
