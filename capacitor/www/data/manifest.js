/* AuraPrep content registry: add content here only; the engines read it automatically.
   L('English','हिंदी') makes bilingual text. IDs must be unique and never renamed (progress is stored against them).
   After adding content, add an entry to `updates` so students get a bell notification. */
(function () {
  const L = (en, hi) => ({ en, hi: hi === undefined ? en : hi });
  const mcq = (id, subject, q, options, answer, explain) => ({ id, subject, type: 'mcq', q, options, answer, explain });
  const fill = (id, subject, q, accept, explain) => ({ id, subject, type: 'fill', q, accept, explain });
  const tf = (id, subject, q, answer, explain) => ({ id, subject, type: 'tf', q, answer, explain });
  const match = (id, subject, q, pairs, explain) => ({ id, subject, type: 'match', q, pairs, explain });

  const subjects = [
    { id: 'hindi', icon: '📝', name: L('Hindi', 'हिंदी'), examDate: '2027-03-02' },
    { id: 'english', icon: '🔤', name: L('English', 'अंग्रेज़ी'), examDate: '2027-03-09' },
    { id: 'maths', icon: '📐', name: L('Maths', 'गणित'), examDate: '2027-03-05' },
    { id: 'science', icon: '🔬', name: L('Science', 'विज्ञान'), examDate: '2027-03-15' },
    { id: 'social-science', icon: '🌏', name: L('Social Science', 'सामाजिक विज्ञान'), examDate: '2027-03-18' },
    { id: 'security', icon: '🛡️', name: L('Security', 'सुरक्षा'), examDate: '2027-02-25' }
  ];

  /* kind: portal | drive | note | link. category: book | note | paper | link. subject may be 'all'.
     Add offline:{sizeKB} ONLY for files stored in this repo (Drive and portals block in-app saving).
     Drive example:
     { id:'maths-paper-2026', subject:'maths', category:'paper', kind:'drive',
       title:L('Maths paper 2026','गणित प्रश्नपत्र 2026'), url:'https://drive.google.com/file/d/FILE_ID/view' } */
  const resources = [
    { id: 'portal-mpbse', subject: 'all', category: 'paper', kind: 'portal', title: L('MPBSE official portal', 'MPBSE आधिकारिक पोर्टल'), url: 'https://mpbse.nic.in/' },
    { id: 'portal-ncert', subject: 'all', category: 'book', kind: 'portal', title: L('NCERT textbooks (choose class 10)', 'NCERT पाठ्यपुस्तकें (कक्षा 10 चुनें)'), url: 'https://ncert.nic.in/textbook.php' },
    { id: 'portal-epathshala', subject: 'all', category: 'book', kind: 'portal', title: L('ePathshala e-books', 'ई-पाठशाला ई-पुस्तकें'), url: 'https://epathshala.nic.in/' },
    { id: 'portal-diksha', subject: 'all', category: 'link', kind: 'portal', title: L('DIKSHA lessons and videos', 'दीक्षा पाठ और वीडियो'), url: 'https://diksha.gov.in/' }
  ].concat(subjects.map((s) => ({
    id: 'note-' + s.id, subject: s.id, category: 'note', kind: 'note',
    title: L(s.name.en + ' quick revision', s.name.hi + ' त्वरित पुनरावृत्ति'),
    url: 'notes/' + s.id + '.html', offline: { sizeKB: 3 }
  })));

  const questions = [
    mcq('hi-1', 'hindi', L('Sthayi bhav of Veer ras?', 'वीर रस का स्थायी भाव क्या है?'), [L('Zeal', 'उत्साह'), L('Grief', 'शोक'), L('Anger', 'क्रोध'), L('Fear', 'भय')], 0, L('Zeal (utsah) is the base emotion.', 'वीर रस का स्थायी भाव उत्साह है।')),
    mcq('hi-2', 'hindi', L('Which samas is "माता-पिता"?', '"माता-पिता" में कौन-सा समास है?'), [L('Dvandva', 'द्वंद्व'), L('Dvigu', 'द्विगु'), L('Tatpurush', 'तत्पुरुष'), L('Bahuvrihi', 'बहुव्रीहि')], 0, L('Both words are equally important.', 'दोनों पद प्रधान हैं।')),
    mcq('hi-3', 'hindi', L('Who wrote Ramcharitmanas?', 'रामचरितमानस के रचयिता कौन हैं?'), [L('Surdas', 'सूरदास'), L('Tulsidas', 'तुलसीदास'), L('Kabir', 'कबीर'), L('Bihari', 'बिहारी')], 1, L('Tulsidas wrote it in Awadhi.', 'तुलसीदास ने इसे अवधी में लिखा।')),
    fill('hi-4', 'hindi', L('Sthayi bhav of Karun ras is ____.', 'करुण रस का स्थायी भाव ____ है।'), ['शोक', 'shok'], L('Karun ras arises from grief.', 'करुण रस शोक से उत्पन्न होता है।')),
    fill('hi-5', 'hindi', L('Surdas mainly wrote in ____ bhasha.', 'सूरदास ने मुख्यतः ____ भाषा में रचना की।'), ['ब्रज', 'ब्रजभाषा', 'braj'], L('He is a great poet of Braj Bhasha.', 'वे ब्रजभाषा के महान कवि हैं।')),
    tf('hi-6', 'hindi', L('A doha has four charans.', 'दोहे में चार चरण होते हैं।'), true, L('Matras alternate 13 and 11.', 'मात्राएँ क्रमशः 13 और 11 होती हैं।')),
    match('hi-7', 'hindi', L('Match ras with sthayi bhav.', 'रस को स्थायी भाव से मिलाइए।'), [[L('Shringar', 'शृंगार'), L('Love', 'रति')], [L('Hasya', 'हास्य'), L('Laughter', 'हास')], [L('Raudra', 'रौद्र'), L('Anger', 'क्रोध')], [L('Bhayanak', 'भयानक'), L('Fear', 'भय')]], L('Each ras has one base emotion.', 'हर रस का एक स्थायी भाव होता है।')),
    mcq('en-1', 'english', L('Passive of "Ravi writes a letter."', '"Ravi writes a letter." का कर्मवाच्य'), [L('A letter is written by Ravi.'), L('A letter was written by Ravi.'), L('A letter has written by Ravi.'), L('A letter is writing by Ravi.')], 0, L('Present passive: is/am/are + past participle.')),
    mcq('en-2', 'english', L('She has lived in Dhar ____ 2018.'), [L('for'), L('since'), L('from'), L('by')], 1, L('"Since" marks a starting point.', '"Since" आरंभ बिंदु बताता है।')),
    mcq('en-3', 'english', L('Synonym of "brave":', '"brave" का पर्यायवाची:'), [L('timid'), L('courageous'), L('lazy'), L('rude')], 1, L('Courageous means brave.', 'Courageous का अर्थ साहसी है।')),
    fill('en-4', 'english', L('Past tense of "go" is ____.', '"go" का भूतकाल ____ है।'), ['went'], L('go, went, gone')),
    fill('en-5', 'english', L('He is ____ honest man. (a / an)'), ['an'], L('"Honest" starts with a vowel sound.', '"Honest" स्वर ध्वनि से शुरू होता है।')),
    tf('en-6', 'english', L('The plural of "child" is "childs".', '"child" का बहुवचन "childs" है।'), false, L('The plural is "children".', 'बहुवचन "children" है।')),
    match('en-7', 'english', L('Match the opposites.', 'विलोम मिलाइए।'), [[L('ancient'), L('modern')], [L('victory'), L('defeat')], [L('expand'), L('shrink')], [L('generous'), L('selfish')]], L('Antonyms have opposite meanings.', 'विलोम के अर्थ उलटे होते हैं।')),
    mcq('ma-1', 'maths', L('Roots of x² − 5x + 6 = 0:', 'x² − 5x + 6 = 0 के मूल:'), [L('2, 3'), L('−2, −3'), L('1, 6'), L('−1, −6')], 0, L('(x−2)(x−3) = 0')),
    mcq('ma-2', 'maths', L('HCF of 26 and 91:', '26 और 91 का म.स.:'), [L('7'), L('13'), L('26'), L('182')], 1, L('26 = 2×13, 91 = 7×13')),
    mcq('ma-3', 'maths', L('10th term of AP 2, 7, 12, …', 'श्रेढ़ी 2, 7, 12, … का 10वाँ पद'), [L('45'), L('47'), L('50'), L('52')], 1, L('2 + 9×5 = 47')),
    fill('ma-4', 'maths', L('sin 30° = ____'), ['1/2', '0.5', '.5'], L('sin 30° = 1/2')),
    fill('ma-5', 'maths', L('Probability of a sure event is ____.', 'निश्चित घटना की प्रायिकता ____ है।'), ['1'], L('A sure event always happens.', 'निश्चित घटना सदैव होती है।')),
    tf('ma-6', 'maths', L('A tangent touches a circle at two points.', 'स्पर्श रेखा वृत्त को दो बिंदुओं पर छूती है।'), false, L('It touches at exactly one point.', 'वह केवल एक बिंदु पर छूती है।')),
    match('ma-7', 'maths', L('Match the values.', 'मान मिलाइए।'), [[L('tan 45°'), L('1')], [L('cos 90°'), L('0')], [L('sin 90° + cos 0°'), L('2')], [L('cos 60°'), L('1/2')]], L('Standard trigonometric values.', 'मानक त्रिकोणमितीय मान।')),
    mcq('sc-1', 'science', L('SI unit of resistance:', 'प्रतिरोध का SI मात्रक:'), [L('Volt', 'वोल्ट'), L('Ampere', 'ऐम्पियर'), L('Ohm', 'ओम'), L('Watt', 'वाट')], 2, L('Resistance is measured in ohm (Ω).', 'प्रतिरोध ओम (Ω) में मापते हैं।')),
    mcq('sc-2', 'science', L('Gas released by zinc with dilute sulphuric acid:', 'जस्ता और तनु सल्फ्यूरिक अम्ल से निकलने वाली गैस:'), [L('Oxygen', 'ऑक्सीजन'), L('Hydrogen', 'हाइड्रोजन'), L('Carbon dioxide', 'कार्बन डाइऑक्साइड'), L('Nitrogen', 'नाइट्रोजन')], 1, L('Zn + H₂SO₄ → ZnSO₄ + H₂')),
    mcq('sc-3', 'science', L('Which tissue carries water in plants?', 'पौधों में जल कौन ले जाता है?'), [L('Phloem', 'फ्लोएम'), L('Xylem', 'ज़ाइलम'), L('Stomata', 'रंध्र'), L('Cambium', 'कैम्बियम')], 1, L('Xylem carries water and minerals.', 'ज़ाइलम जल और खनिज ले जाता है।')),
    fill('sc-4', 'science', L('pH of a neutral solution is ____.', 'उदासीन विलयन का pH ____ है।'), ['7'], L('Below 7 acidic, above 7 basic.', '7 से कम अम्लीय, अधिक क्षारीय।')),
    fill('sc-5', 'science', L('12 V across 6 Ω gives ____ A.', '6 Ω पर 12 V से ____ A धारा।'), ['2', '2a'], L('I = V/R = 2 A')),
    tf('sc-6', 'science', L('Rusting of iron is a physical change.', 'जंग लगना भौतिक परिवर्तन है।'), false, L('A new substance forms.', 'नया पदार्थ बनता है।')),
    match('sc-7', 'science', L('Match organ and function.', 'अंग को कार्य से मिलाइए।'), [[L('Kidney', 'वृक्क'), L('Filters blood', 'रक्त छानना')], [L('Lungs', 'फेफड़े'), L('Gas exchange', 'गैस विनिमय')], [L('Liver', 'यकृत'), L('Makes bile', 'पित्त बनाना')], [L('Heart', 'हृदय'), L('Pumps blood', 'रक्त पंप करना')]], L('Basic life processes.', 'जैव प्रक्रम।')),
    mcq('ss-1', 'social-science', L('Year of the Dandi March:', 'दांडी यात्रा का वर्ष:'), [L('1920'), L('1930'), L('1942'), L('1919')], 1, L('Gandhiji broke the salt law in 1930.', 'गांधीजी ने 1930 में नमक कानून तोड़ा।')),
    mcq('ss-2', 'social-science', L('Best soil for cotton:', 'कपास के लिए उपयुक्त मिट्टी:'), [L('Alluvial', 'जलोढ़'), L('Black', 'काली'), L('Red', 'लाल'), L('Laterite', 'लैटेराइट')], 1, L('Black soil holds moisture.', 'काली मिट्टी नमी रखती है।')),
    mcq('ss-3', 'social-science', L('The Narmada rises from:', 'नर्मदा का उद्गम:'), [L('Amarkantak', 'अमरकंटक'), L('Multai', 'मुलताई'), L('Janapav', 'जानापाव'), L('Gangotri', 'गंगोत्री')], 0, L('Amarkantak, Madhya Pradesh.', 'अमरकंटक, मध्य प्रदेश।')),
    fill('ss-4', 'social-science', L('The Constitution came into force in ____.', 'संविधान वर्ष ____ में लागू हुआ।'), ['1950'], L('26 January 1950', '26 जनवरी 1950')),
    fill('ss-5', 'social-science', L('Quit India Movement began in ____.', 'भारत छोड़ो आंदोलन ____ में शुरू हुआ।'), ['1942'], L('August 1942', 'अगस्त 1942')),
    tf('ss-6', 'social-science', L('Coal is a renewable resource.', 'कोयला नवीकरणीय संसाधन है।'), false, L('It takes millions of years to form.', 'इसके बनने में लाखों वर्ष लगते हैं।')),
    match('ss-7', 'social-science', L('Match dam and river.', 'बाँध को नदी से मिलाइए।'), [[L('Sardar Sarovar', 'सरदार सरोवर'), L('Narmada', 'नर्मदा')], [L('Hirakud', 'हीराकुंड'), L('Mahanadi', 'महानदी')], [L('Gandhi Sagar', 'गांधी सागर'), L('Chambal', 'चंबल')], [L('Tehri', 'टिहरी'), L('Bhagirathi', 'भागीरथी')]], L('Major river projects.', 'प्रमुख नदी परियोजनाएँ।')),
    mcq('se-1', 'security', L('Fire service number:', 'अग्निशमन सेवा का नंबर:'), [L('100'), L('101'), L('108'), L('1098')], 1, L('101 is fire; 112 is the single emergency number.', '101 अग्निशमन; 112 एकल आपात नंबर।')),
    mcq('se-2', 'security', L('In PASS, "A" means:', 'PASS में "A" का अर्थ:'), [L('Alarm', 'अलार्म'), L('Aim at the base', 'आधार पर निशाना'), L('Attack', 'हमला'), L('Avoid', 'बचना')], 1, L('Aim at the base of the fire.', 'आग के आधार पर निशाना लगाएँ।')),
    mcq('se-3', 'security', L('A gate pass is used to:', 'गेट पास का उपयोग:'), [L('Record entry and exit', 'प्रवेश-निकास दर्ज करना'), L('Pay salary', 'वेतन देना'), L('Mark exams', 'परीक्षा जाँचना'), L('Sell tickets', 'टिकट बेचना')], 0, L('It controls who moves in and out.', 'यह आने-जाने पर नियंत्रण रखता है।')),
    fill('se-4', 'security', L('Fire triangle: fuel, heat and ____.', 'अग्नि त्रिकोण: ईंधन, ऊष्मा और ____।'), ['oxygen', 'ऑक्सीजन', 'आक्सीजन'], L('Remove any one and the fire stops.', 'कोई एक हटाएँ तो आग बुझती है।')),
    fill('se-5', 'security', L('India\'s single emergency number is ____.', 'भारत का एकल आपातकालीन नंबर ____ है।'), ['112'], L('112 reaches police, fire and ambulance.', '112 से पुलिस, अग्निशमन, एम्बुलेंस।')),
    tf('se-6', 'security', L('Use water on an electrical fire.', 'बिजली की आग पर पानी डालें।'), false, L('Water conducts electricity; use CO₂ or dry powder.', 'पानी विद्युत चालक है; CO₂ या ड्राई पाउडर लें।')),
    match('se-7', 'security', L('Match fire class and material.', 'अग्नि वर्ग को पदार्थ से मिलाइए।'), [[L('Class A', 'वर्ग A'), L('Wood, paper', 'लकड़ी, कागज़')], [L('Class B', 'वर्ग B'), L('Flammable liquids', 'ज्वलनशील द्रव')], [L('Class C', 'वर्ग C'), L('Flammable gases', 'ज्वलनशील गैसें')], [L('Class D', 'वर्ग D'), L('Metals', 'धातु')]], L('Classes used in India.', 'भारत में प्रयुक्त वर्ग।'))
  ];

  const prac = (id, subject, branch, title, aim, apparatus, procedure, columns, rows, precautions, viva) =>
    ({ id, subject, branch, title, aim, apparatus, procedure, columns, rows, precautions, viva });
  const practicals = [
    prac('phy-ohm', 'science', L('Physics', 'भौतिकी'), L("Verify Ohm's law", 'ओम के नियम का सत्यापन'),
      L('Study how current depends on potential difference.', 'विभवांतर और धारा का संबंध जानना।'),
      [L('Cells, resistor, ammeter, voltmeter, rheostat, key, wires', 'सेल, प्रतिरोधक, अमीटर, वोल्टमीटर, धारा नियंत्रक, कुंजी, तार')],
      [L('Connect ammeter in series, voltmeter in parallel.', 'अमीटर श्रेणी में, वोल्टमीटर पार्श्व में जोड़ें।'), L('Close the key and note V and I.', 'कुंजी बंद कर V, I लिखें।'), L('Adjust the rheostat for more readings.', 'धारा नियंत्रक बदलकर और पाठ्यांक लें।'), L('Find V/I and plot the graph.', 'V/I निकालें और ग्राफ बनाएँ।')],
      [L('V (volt)'), L('I (A)'), L('V/I (Ω)')], 4,
      [L('Keep connections tight.', 'जोड़ कसे रखें।'), L('Open the key between readings.', 'पाठ्यांकों के बीच कुंजी खोलें।')],
      [[L('Unit of resistance?', 'प्रतिरोध का मात्रक?'), L('Ohm', 'ओम')], [L('Shape of V–I graph?', 'V–I ग्राफ का आकार?'), L('Straight line through origin', 'मूल बिंदु से सरल रेखा')]]),
    prac('chem-ph', 'science', L('Chemistry', 'रसायन'), L('Find the pH of samples', 'नमूनों का pH ज्ञात करना'),
      L('Find pH of common solutions with pH paper.', 'pH पत्र से विलयनों का pH जानना।'),
      [L('Test tubes, pH paper, colour chart, dropper, samples', 'परखनली, pH पत्र, रंग चार्ट, ड्रॉपर, नमूने')],
      [L('Put a drop on pH paper.', 'pH पत्र पर बूँद डालें।'), L('Match with the colour chart.', 'रंग चार्ट से मिलाएँ।'), L('Note pH and nature.', 'pH और प्रकृति लिखें।')],
      [L('Sample', 'नमूना'), L('pH'), L('Nature', 'प्रकृति')], 4,
      [L('Use a clean dropper each time.', 'हर बार साफ ड्रॉपर लें।'), L('Never taste chemicals.', 'रसायन कभी न चखें।')],
      [[L('pH of pure water?', 'शुद्ध जल का pH?'), L('7')]]),
    prac('bio-stomata', 'science', L('Biology', 'जीव विज्ञान'), L('Stomata in a leaf peel', 'पत्ती की झिल्ली में रंध्र'),
      L('Make a temporary mount and observe stomata.', 'अस्थायी आरोपण बनाकर रंध्र देखना।'),
      [L('Leaf, slide, cover slip, safranin, glycerine, microscope', 'पत्ती, स्लाइड, कवर स्लिप, सैफ्रानिन, ग्लिसरीन, सूक्ष्मदर्शी')],
      [L('Peel the lower surface of a leaf.', 'पत्ती की निचली झिल्ली उतारें।'), L('Stain with safranin, mount in glycerine.', 'सैफ्रानिन से रंगकर ग्लिसरीन में रखें।'), L('Add cover slip and observe.', 'कवर स्लिप लगाकर देखें।')],
      [L('Part seen', 'दिखा भाग'), L('Feature', 'विशेषता')], 3,
      [L('Avoid air bubbles.', 'बुलबुले न आने दें।'), L('Do not over-stain.', 'अधिक अभिरंजन न करें।')],
      [[L('Which cells control the pore?', 'रंध्र को कौन नियंत्रित करता है?'), L('Guard cells', 'द्वार कोशिकाएँ')]]),
    prac('sec-fire', 'security', L('Vocational', 'व्यावसायिक'), L('Using a fire extinguisher', 'अग्निशामक का उपयोग'),
      L('Practise the PASS method safely.', 'PASS विधि का सुरक्षित अभ्यास।'),
      [L('Training extinguisher, fire class chart', 'प्रशिक्षण अग्निशामक, अग्नि वर्ग चार्ट')],
      [L('Raise the alarm; keep an exit behind you.', 'अलार्म बजाएँ; निकास पीछे रखें।'), L('Pull the pin.', 'पिन खींचें।'), L('Aim at the base.', 'आधार पर निशाना लगाएँ।'), L('Squeeze and sweep.', 'दबाकर दाएँ-बाएँ घुमाएँ।')],
      [L('Extinguisher', 'अग्निशामक'), L('Fire class', 'अग्नि वर्ग')], 3,
      [L('Practise only with a teacher.', 'केवल शिक्षक के साथ अभ्यास करें।'), L('Leave if the fire grows.', 'आग बढ़े तो बाहर निकलें।')],
      [[L('For an electrical fire?', 'बिजली की आग के लिए?'), L('CO₂ or dry powder', 'CO₂ या ड्राई पाउडर')]]),
    prac('sec-aid', 'security', L('Vocational', 'व्यावसायिक'), L('Bandaging a bleeding wound', 'घाव पर पट्टी बाँधना'),
      L('Control bleeding with pressure and a bandage.', 'दबाव और पट्टी से रक्तस्राव रोकना।'),
      [L('First aid box, gloves, gauze, roller bandage', 'प्राथमिक उपचार पेटी, दस्ताने, गॉज़, पट्टी')],
      [L('Check for danger and wear gloves.', 'खतरा जाँचें, दस्ताने पहनें।'), L('Press gauze firmly on the wound.', 'गॉज़ से घाव दबाएँ।'), L('Wrap, not too tight.', 'पट्टी बाँधें, बहुत कसकर नहीं।'), L('Call for medical help.', 'चिकित्सा सहायता बुलाएँ।')],
      [L('Step', 'चरण'), L('Done well?', 'सही हुआ?')], 4,
      [L('Do not pull out a stuck object.', 'धँसी वस्तु न निकालें।')],
      [[L('Is the bandage too tight?', 'पट्टी अधिक कसी है?'), L('Fingers should stay warm and pink.', 'उँगलियाँ गर्म और गुलाबी रहें।')]])
  ];

  const chk = (id, subject, items) => ({ id, subject, title: L('Practice checklist', 'अभ्यास सूची'), items });
  const checklists = [
    chk('chk-hindi', 'hindi', [L('Letter and application formats', 'पत्र व आवेदन प्रारूप'), L('Two essay outlines', 'दो निबंध रूपरेखाएँ'), L('Ras, chhand, alankar examples', 'रस, छंद, अलंकार उदाहरण'), L('Project file ready', 'परियोजना फ़ाइल तैयार')]),
    chk('chk-english', 'english', [L('One unseen passage daily', 'रोज़ एक अपठित गद्यांश'), L('Letter and paragraph writing', 'पत्र व अनुच्छेद लेखन'), L('Speaking practice', 'बोलने का अभ्यास'), L('Project file ready', 'परियोजना फ़ाइल तैयार')]),
    chk('chk-maths', 'maths', [L('Formula notebook', 'सूत्र कॉपी'), L('Construction practice', 'रचना अभ्यास'), L('Graphs of linear equations', 'रैखिक समीकरण ग्राफ'), L('Project file ready', 'परियोजना फ़ाइल तैयार')]),
    chk('chk-sst', 'social-science', [L('Map: rivers and dams', 'मानचित्र: नदियाँ और बाँध'), L('Map: soils and minerals', 'मानचित्र: मिट्टी और खनिज'), L('Freedom movement timeline', 'स्वतंत्रता आंदोलन समय-रेखा'), L('Project file ready', 'परियोजना फ़ाइल तैयार')])
  ];

  /* A new step/decision drill only needs a new {type:'scenario'} entry. A new KIND of lab:
     add src:'js/my-lab.js' and call AuraLabs.register('my-type', fn) in that file. */
  const labs = [
    { id: 'lab-ohm', type: 'ohm', subject: 'science', title: L("Ohm's Law Circuit", 'ओम का नियम परिपथ'), instructions: L('Move the sliders and set the current to each target.', 'स्लाइडर चलाकर धारा को हर लक्ष्य पर लाएँ।'), targets: [2, 0.5, 1.5] },
    { id: 'lab-ph', type: 'ph', subject: 'science', title: L('pH Strip Tester', 'pH पट्टी परीक्षक'), instructions: L('Tap a sample, watch the strip, then decide its nature.', 'नमूना चुनें, पट्टी देखें, प्रकृति बताएँ।'),
      samples: [[L('Lemon juice', 'नींबू रस'), 2], [L('Vinegar', 'सिरका'), 3], [L('Milk', 'दूध'), 6], [L('Pure water', 'शुद्ध जल'), 7], [L('Baking soda', 'खाने का सोडा'), 9], [L('Soap water', 'साबुन का पानी'), 10], [L('NaOH solution', 'NaOH विलयन'), 13]] },
    { id: 'lab-security', type: 'scenario', subject: 'security', title: L('Security Trade Drill', 'सुरक्षा ट्रेड अभ्यास'), instructions: L('Tap the steps in order, then make the decision.', 'चरण सही क्रम में चुनें, फिर निर्णय लें।'),
      scenarios: [
        { title: L('Fire Safety', 'अग्नि सुरक्षा'), steps: [L('Raise the alarm', 'अलार्म बजाएँ'), L('Call 101', '101 पर फ़ोन करें'), L('Guide people to the exit', 'लोगों को निकास तक ले जाएँ'), L('Count at the assembly point', 'सभा स्थल पर गिनती करें')],
          question: L('Smoke fills a corridor. What do you do?', 'गलियारे में धुआँ है। क्या करेंगे?'), options: [L('Stay low, use the stairs', 'झुककर सीढ़ियों से निकलें'), L('Use the lift', 'लिफ्ट लें'), L('Go back for bags', 'बैग लेने लौटें')], answer: 0, explain: L('Smoke rises and lifts can fail.', 'धुआँ ऊपर उठता है और लिफ्ट रुक सकती है।') },
        { title: L('Gate Pass', 'गेट पास'), steps: [L('Greet and ask the purpose', 'अभिवादन कर उद्देश्य पूछें'), L('Check identity', 'पहचान जाँचें'), L('Confirm with the host', 'मेज़बान से पुष्टि करें'), L('Record details and issue pass', 'विवरण लिखकर पास दें')],
          question: L('A visitor has no ID and insists on entering.', 'बिना पहचान पत्र आगंतुक अंदर जाने पर अड़ा है।'), options: [L('Let them in', 'जाने दें'), L('Politely stop and inform supervisor', 'विनम्रता से रोकें, पर्यवेक्षक को बताएँ'), L('Shout', 'चिल्लाएँ')], answer: 1, explain: L('Follow procedure and escalate calmly.', 'प्रक्रिया मानें और शांति से सूचना दें।') },
        { title: L('First Aid', 'प्राथमिक उपचार'), steps: [L('Check for danger', 'खतरा जाँचें'), L('Check response', 'प्रतिक्रिया जाँचें'), L('Call 108', '108 पर फ़ोन करें'), L('Check breathing and give care', 'साँस जाँचें और उपचार दें')],
          question: L('Someone has a minor burn. First action?', 'किसी को हल्का जला है। पहला कदम?'), options: [L('Apply ice', 'बर्फ लगाएँ'), L('Cool under running water', 'बहते पानी से ठंडा करें'), L('Apply toothpaste', 'टूथपेस्ट लगाएँ')], answer: 1, explain: L('Use cool running water for about 20 minutes.', 'लगभग 20 मिनट बहता ठंडा पानी डालें।') }
      ] }
  ];

  const updates = [
    { id: 'upd-launch', title: L('Welcome to AuraPrep', 'AuraPrep में स्वागत है'), body: L('Quizzes, practicals, mini-labs and quick notes are ready.', 'क्विज़, प्रायोगिक, मिनी-लैब और त्वरित नोट्स तैयार हैं।') }
  ];

  window.AURA_DATA = { schemaVersion: 1, exam: { countdownTo: '2027-02-25T09:00:00+05:30' }, subjects, resources, questions, practicals, checklists, labs, updates };
})();
