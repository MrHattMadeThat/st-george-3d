const grearson = 'Anita Grearson, “History of St. George” (1965)';
const patrick = 'Patrick Clinch, letter of 4 September 1835';
const lumber = 'M. Eulalia O’Halloran, “St. George Lumbering Industry” (1983)';
export const stops = [
  {
    date: '10 November 1783', title: 'A landing before winter', scene: 'landing',
    caption: 'St. George Basin, below the falls. The vessel anchors where the granite schooner will later load for Boston.',
    reading: 'The Magaguadavic ran through Peskotomuhkati homeland long before Lieutenant Peter Clinch arrived. After the American Revolution, Clinch led a party of disbanded soldiers from Fort Cumberland. They waited so long for a vessel that it was November when they finally came ashore. Snow fell that night as Clinch slept outdoors.',
    source: patrick + ' and ' + grearson,
    note: 'Patrick recalled what his father and other settlers had told him. This reconstruction chooses the basin below the falls. His letter says “mouth” of the river. Grearson identifies two possible meanings, the basin below the falls or the estuary at Midjic Point.',
    question: 'Why did the party face snow almost as soon as it landed?',
    options: ['They chose to wait for the river to freeze.', 'A long wait for transport delayed their arrival until November.', 'They had already spent the winter at the falls.'], answer: 1,
    why: 'Waiting for a vessel left little time to find shelter before the first snowfall.'
  },
  {
    date: 'Winter 1783–84 · spring 1784', title: 'Returning to the falls', scene: 'return',
    caption: 'The lower falls mark the site of the settlement that people called Magaguadavic.',
    reading: 'Grearson recounts a winter spent in Saint John and a return in spring. Clinch secured land by the lower falls. A later newspaper account remembers two Indigenous companions who had explored the river with him. O’Halloran describes a sawmill on the east bank, where settlers could turn local timber into boards for their homes.',
    source: grearson + ', “Glimpses of the Past” (Saint Croix Courier, 1893), and ' + lumber,
    question: 'Why did a sawmill matter to families settling near the falls?',
    options: ['It marked out their property lines.', 'It supplied provisions from Saint John.', 'It cut nearby timber into boards for houses.'], answer: 2,
    why: 'A mill could turn logs into building material close to the new homes.'
  },
  {
    date: '1784–86', title: 'Waiting for a piece of ground', scene: 'survey',
    caption: 'Survey lines divide a clearing into lots. The boundaries shown here are illustrative.',
    reading: 'Having tools was one thing. Knowing which ground would belong to your family was another. Patrick Clinch wrote that the government supplied tools, bedding and provisions, but it took two or three years to survey and grant all the lots. Some settlers fished or made shingles while they waited. When provisions ran out, some families left.',
    source: patrick, question: 'Why might a family hesitate to clear a field?',
    options: ['Its lot had yet to be surveyed and granted.', 'Fishing was the only work permitted.', 'The settlers had received no tools.'], answer: 0,
    why: 'Clearing took labour, and families could still be unsure which piece of land they would receive.'
  },
  {
    date: 'The early settlement winters', title: 'Moose in the deep snow', scene: 'winter',
    caption: 'On the snowy ground above the basin, two settlers on snowshoes follow a moose.',
    reading: 'Once government provisions ran out, families had to find more of their own food. Patrick Clinch remembered winters when moose meat helped feed the settlement. He described people on snowshoes pursuing moose through deep snow. Some also took hides and tallow. He wrote that the heavy hunting was followed by a winter when people saw no moose at all.',
    source: patrick, note: 'Patrick describes these winters without giving a year or naming a particular hunter. The pursuit here illustrates his account.',
    question: 'What change did Patrick remember after several seasons of heavy hunting?',
    options: ['Moose became hard to find.', 'Families stopped needing winter food.', 'The government resumed its deliveries.'], answer: 0,
    why: 'Patrick contrasted the earlier abundance of moose with their disappearance the following winter.'
  },
  {
    date: '1786–90', title: 'How a town name travelled', scene: 'towns',
    caption: 'Visit the original St. George on the Letang Peninsula and Magaguadavic at the falls.',
    reading: 'In 1786 surveyors laid out a different town on the Letang Peninsula, opposite Fry’s Island. This was the place then called St. George. It had 128 town lots and 25 garden lots. Grearson relates that a forest fire destroyed it in 1790. Some survivors moved to the settlement by the falls and brought their town’s name with them.',
    source: grearson, question: 'How does Grearson explain the name St. George at the falls?',
    options: ['Clinch named the landing place on his first night.', 'People from the burned peninsula town carried the name there.', 'The first granite company chose the name.'], answer: 1,
    why: 'Magaguadavic at the falls and St. George on the peninsula were distinct settlements before the fire.'
  },
  {
    date: '1835 → the 1870s', title: 'From boards to blocks', scene: 'industry',
    caption: 'At the falls, water powered machinery. Below them, tidal water gave vessels access to the bay.',
    reading: 'By 1835 Patrick counted between eighty and ninety sawmills across Charlotte County. In the 1870s a new industry drew on the same river. The Bay of Fundy Red Granite Company quarried red stone near Lake Utopia and built a finishing plant at the falls. Follow a block through the next era to see how workers moved such a heavy cargo from the quarry to a ship.',
    source: patrick + ' and M. Eulalia O’Halloran, “History of the Granite Industry in St. George” (1968)',
    question: 'What advantage linked the lumber and granite trades?',
    options: ['Both worked only in winter.', 'Both depended on the original town lots.', 'Both could use the river for power and transport.'], answer: 2,
    why: 'The falls offered power for mills, and the water below connected their products to shipping.'
  }
];

