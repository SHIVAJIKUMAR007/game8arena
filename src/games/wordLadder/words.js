// Word Ladder word lists for three and four letter words (five letter words come from Word Guess's dictionary).
//
// Each list is split into three familiarity bands, hand-picked from ordinary English:
//   band 1 = everyday words a child knows, band 2 = familiar words most adults use, band 3 = less common but fair.
// No proper nouns, abbreviations, slurs or crude words. A word appears in exactly one band. Tests check that every
// list is well formed and that the word graph is connected enough to make paths of every length the game asks for.
const words = s => s.trim().split(/\s+/)

const THREE_1 = words(`
  cat bat hat mat rat sat fat pat can fan man pan ran tan van bag big dig fig pig wig bit fit hit kit
  pit sit bed red bet get jet let net pet set wet dog fog hog log bun fun gun run sun bud bug hug jug
  mug rug cap lap map nap tap dip hip lip sip tip cop hop mop pop top box fox cot dot hot lot not pot
  cow now bow row low owl ant arm art ate bay day hay may pay ray say way boy toy joy key ear eat egg
  end eye fur gas hen ten pen men leg yes sky try cry dry fly why tin win pin lid kid did mud sad bad
  dad mad pad cab cut hut nut but jam ham sea tea bee see bus sum gum car bar jar war ice use one two
  six tie die lie pie toe rod nod pod add all ink law saw jaw paw zoo web son sob
`)

const THREE_2 = words(`
  ace act age ago aid aim air ale and any ape apt arc ash ask ban bog cog den dim din dug fin fed fib
  fix foe fee gap gem gut hid hub hum ill jab lab lad lag mix nag nip oak oar oat odd off oil old our
  out owe pal ply pub rag ram raw rib rid rim rip rot rub sag sap sew shy sin sir sow spy sub sue tab
  tag tar tax the tug urn vow wag wax wed who wit woe yam yet zip
`)

const THREE_3 = words(`
  awl ewe fen gnu hew ilk jib keg lye nib oaf orb pew rue sty tun vim wen yew elm elk eel ebb gab gig
  imp jot kin lax nab ode ohm pry rye sod vat yap yen fob fop hob jag
`)

const FOUR_1 = words(`
  ball bell bill fall fill hall hill mall mill pill sell tall tell till wall well will wish fish dish
  bake cake fake lake make rake take wake game came fame name same tame date gate hate late mate rate
  bike hike like pike bite kite site cave gave save wave have bone cone done gone hone lone tone zone
  cold bold fold gold hold mold sold told card hard lard yard ward warm farm harm barn darn worm word
  cord lord cork fork pork work cook book hook look took boot foot hoot root soot toot moon noon soon
  food good hood mood wood cool fool pool tool rain gain main pain vain lane cane mane pane sane vane
  line fine mine nine pine wine dine vine rice dice mice nice vice lice rose hose nose pose lose dose
  home dome come some sock rock lock dock mock back pack rack sack tack jack lack hack bark dark park
  mark lark bank tank rank sank sink pink link wink mink rink ring king sing wing sung hung lung rung
  song long gong hand band land sand wand find kind mind wind bind hind bend lend mend send tend best
  nest pest rest test vest west jest zest belt felt melt pelt bull full pull dull gull hull ship chip
  chop shop stop step stem slip slap slam slim slid slit slot slow snow snap swap swim
`)

const FOUR_2 = words(`
  able acid aged aide ally apex arch area atom aunt aura avid axle bait bald bard base bash bath bead
  beam bean bear beat beef beer beet blot blow blue blur boat body boil bolt bond boom boss both bowl
  bulk bump burn bush busy buzz cafe calm camp cape care cart case cash cast chat chin chew cite city
  clap clay clip club clue coal coat code coil coin cope copy core corn cost cozy crew crop crow cube
  cure curl cute dame damp dare dart dash data dawn deal dear deck deed deep deer dent desk dial diet
  dirt disk dive doom door dove down drag draw drew drip drop drum duck dude duel dune dusk dust duty
  each earn east easy edge else envy epic even ever evil exit face fact fade fail fair fang fare fast
  fate fawn fear feat feed feel fern file film firm flag flap flat flaw flee flew flip flow foam foil
  folk fond font fore form fort foul four free frog from fuel fund fuse gale gaze gear gift girl give
  glad glow glue goal goat gown grab gray grew grid grim grin grip grow gulf gust hail hair half hang
  hare harp haze head heal heap hear heat heel held helm help herd here hero hide high hint hire hive
  hole holy hope horn host hour huge hunt hurt hush hymn idea idle inch iron isle item jail jazz join
  joke jump jury just keen keep kept kick kiss knee knew knit knot know lace lady laid lamb lamp lawn
  lazy lead leaf leak lean leap left lens less liar lick life lift lily limb lime limp list live load
  loaf loan loft loop lost loud love luck lump lush mail male mask mass mast math maze meal mean meat
  meet menu mild mile milk mint miss mist moan moat mode mole moss most moth move much must myth nail
  near neat neck need news next nick node none norm note oath obey odds omit once only onto open oral
  oven over pace page paid pair pale palm pant part pass past path peak pear peel peer pick pier pile
  pipe plan play plot plug plum plus poem poet poke pole poll pond pony poor port post pour pray prey
  pump pure push quit quiz race raft rage raid rail rare rash read real rear reed reef rely rent rich
  ride rise risk road roam roar robe role roll roof room rope rude ruin rule rush rust safe sail salt
  scan scar seal seat seed seek seem seen self shed shin shoe shot show shut sick side sigh sign silk
  size skin skip slab soak soap soar soft soil sole sore sort soul soup sour span spin spit spot spun
  spur stab stag star stay stir stub such suit sure surf swan tail tale talk tape task taxi team tear
  teen term text than that them then they thin this thus tide tidy tile time tiny tire toad toll tomb
  tour town trap tray tree trim trip true tube tuck tune turn twin type ugly unit upon urge used user
  vase vast veil vein verb very view vote wade wage wait walk want warn wash wasp weak wear weed week
  weep went were what when whom wide wife wild wipe wire wise with wolf wool wore wrap yarn year yell
  yoga your zero zoom
`)

const FOUR_3 = words(`
  abet ache acre adze alms amid anew apse arid atop avow awry ably bale balm bane bask bawl bevy bide
  bile blip boar bode bran brat brig brim brow bulb bunk burr cask cede chub clam clod clot cove crag
  cram crib curb cusp daft dale dank deft dell dill dime dire dirk dole dour dray drub dupe earl eddy
  eras erne ewer fain fend fete fief fife flab flax gall gash gird glib glum gnat gnaw gore grub guff
  hale halo hasp haul hazy heft hemp hilt hoof hoop howl hulk hump hurl husk inky jade jilt jibe keel
  kelp kiln kilt lank laud lilt lisp loam lope lore lout lull lure lurk maul mead meek mere mesh mews
  mire moor mope mule murk muse mute nape nave newt nook oboe ogle ooze opal pall pang pare peck pert
  pith plod plow ploy pomp pore prod prow puck puff pulp purr quay quip rant rasp reek rend rind rite
  rive romp rook rout rune ruse sage sash scab sear sect shun silt sire slat slew sloe slog slum slur
  smug snag snub sown spar spat spew spry sulk sump swab swat swig tarn taut teal tern thaw thud tuft
  tusk vale vial vise void vole wane wart wean weir welt whet whim whip wick wily wisp yawn yore zeal
`)

export const THREE_LETTER = [THREE_1, THREE_2, THREE_3]
export const FOUR_LETTER = [FOUR_1, FOUR_2, FOUR_3]
