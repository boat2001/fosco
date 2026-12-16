// College people directory: management, officers and staff.
//
// Every person is listed once in PEOPLE, keyed by a stable id that is also the
// profile's deep link (?profile=<id>). The lists further down only say where a
// person appears and in what role, so someone who is both a lecturer and an
// officer has one profile showing every role they hold.
//
// Names, roles and photographs come from the original fosco.edu.gh staff and
// department pages, updated from Website Update Form for Staff.csv (November 2026). `bio`, `qualifications` and `email` are optional — fill
// these in as the College supplies them and the profile modal will show them.

export const PEOPLE = {
  // Principal from 1 November 2026. TODO: profile and qualifications still to be supplied by the College.
  'dandy-george-dampson': { image: '/media/staff/dandy-george-dampson.jpg', name: 'Prof. Dandy George Dampson' },
  // Governing Council chair. TODO: name, photograph and profile still to be supplied by the College.
  'council-chair': {
    name: 'Name to be confirmed',
    bio: [
      'The Chairperson leads the Governing Council of Foso College of Education, the body responsible under the Colleges of Education Act, 2012 (Act 847) for setting the College’s policies, approving its budget and overseeing its governance.',
      'Council works alongside the Principal and College management to safeguard academic standards, sound financial management and the welfare of lecturers, staff and student teachers.',
    ],
  },
  'regina-sally-maison': { name: 'Dr. Regina Sally Maison', image: '/media/2021/12/99A4949.jpg' },
  'kwabena-kyereme': {
    name: "Mr. Kwabena Ampaben-Kyereme",
    email: "k.ampaben-kyereme@fosco.edu.gh",
    phone: "0555389863",
    bio: [
      "KWABENA AMPABEN-KYEREME, FCCA, CA (GH)",
      "MBA, LLB, BCom, BEd",
      "Acting Finance Officer / Head of Finance",
      "Kwabena Ampaben-Kyereme is an accomplished Chartered Accountant and seasoned finance professional with 11 years of post-qualification experience and extensive expertise in strategic financial management, public financial administration, institutional governance, procurement and contract management.",
      "He is a Fellow of the Association of Chartered Certified Accountants (FCCA), United Kingdom, and a member of the Institute of Chartered Accountants, Ghana (ICAG). He also holds a certification in Public Financial Management from the International Monetary Fund (IMF).",
      "Prior to joining Foso College of Education as Finance Officer in November 2020, he served as a Finance Advisor at Ipas, an international nonprofit organisation headquartered in North Carolina, United States of America, where he was responsible for procurement, contract management and accounting and finance functions.",
      "He holds a Master of Business Administration in Accounting, a Bachelor of Commerce and a Bachelor of Education, all from the University of Cape Coast, as well as a Bachelor of Laws (LLB) from Central University.",
      "As Head of Finance, he provides strategic financial leadership and expert professional advice to Management and the Governing Council. He oversees the College’s financial planning, budgeting, financial reporting, resource mobilisation, expenditure management, internal controls and statutory compliance.",
      "His distinctive multidisciplinary background in accounting, finance, law and education provides him with a comprehensive perspective on institutional leadership, corporate governance and regulatory compliance.",
      "He is committed to professional excellence, ethical leadership, fiscal discipline, transparency and accountability, with a firm conviction that sound financial governance is fundamental to institutional excellence, sustainable growth and the effective delivery of the College’s educational mandate.",
    ],
    image: "/media/2021/12/99A4837-e1687962486564.jpg",
  },
  'ebenezer-takyi-danquah': {
    name: "Mr. Ebenezer Takyi-Danquah",
    email: "e.takyi-danquah@fosco.edu.gh",
    phone: "0244083589",
    bio: [
      "BRIEF PROFESSIONAL PROFILE",
      "Mr. Ebenezer Takyi-Danquah, CA",
      "College Internal Auditor, Foso College of Education",
      "Mr. Ebenezer Takyi-Danquah is a Chartered Accountant, finance professional, educator and researcher with over eight years of professional experience in accounting, internal auditing, financial management, risk management and corporate governance. His work focuses on strengthening institutional accountability, promoting regulatory compliance, safeguarding institutional resources and enhancing operational efficiency.",
      "Academic and Professional Qualifications",
      "- Master of Commerce (MCom) in Finance – University of Cape Coast.\n- Bachelor of Commerce (BCom) in Accounting, First Class Honours – University of Cape Coast.\n- Chartered Accountant (CA) – Institute of Chartered Accountants, Ghana (ICAG).\n- Post-Chartered Diploma in Forensic Audit.\n- Professional Teacher Training – Komenda College of Education.",
      "Professional Background",
      "Before joining Foso College of Education, Mr. Takyi-Danquah served as an Internal Auditor in two rural banks in Ghana, where he acquired considerable experience in financial controls, risk assessment, regulatory compliance and institutional governance. He also serves as an Assistant Lecturer at the University of Cape Coast, Institute of Distance Learning, teaching courses in accounting, finance and auditing.",
      "As College Internal Auditor at FOSCO, he provides independent assurance and advisory services to Management, the Audit Committee and the Governing Council, contributing to effective governance, prudent resource utilisation and institutional development.",
      "His professional and research interests include corporate governance, forensic auditing, risk management, financial management, environmental and sustainable finance, and the application of artificial intelligence in finance and auditing. He is passionate about professional excellence, ethical leadership, research and mentorship.",
    ],
    image: "/media/2021/12/99A4828.jpg",
  },
  'rebecca-esi-ampofo': {
    name: "Ms. Rebecca Esi Ampofo",
    email: "r.ampofo@fosco.edu.gh",
    phone: "024 330 7478",
    bio: [
      "Ms.Rebeccs Esi Ampofo Lecturer, Arts and Social Sciences Department \nQualification\n.M.Ed Teacher Education\n.Mphil Basic Education ( Social Studies)\nProfessional Background: Ms Rebecca Esi Ampofo before joining the College has had \nyears of teaching experience where she had mentored a number of student teachers. At Fosco she teaches courses in Social Studies such as Human -Land Issues in Ghana, Principles and Methods of Teaching Social Studies and others. Her Professional interest incudes classroom teachers' assessment literacy, pre-service as well as in- service teachers' mentoring.",
    ],
    image: "/media/2022/06/99A4869.jpg",
  },
  'michael-brewu-mensah': { name: 'Mr. Michael Brewu Mensah', image: '/media/2021/12/99A4841.jpg' },
  'eddie-essel-dadzie': { name: 'Mr. Eddie Essel-Dadzie', image: '/media/2022/05/99A4810.jpg' },
  'jonathan-lord-sam': {
    name: "Mr. Jonathan Lord-Sam",
    email: "j.lord-sam@fosco.edu.gh",
    phone: "0543923558",
    bio: [
      "Mr. Jonathan Lord-Sam \nMr. Jonathan Lord-Sam is the Head of the College Stores. His responsibility is to operate, manager and control the college stores.\nAcademic Qualifications \n* Mcom procurement and supply chain management (UCC)\n* Msc procurement and supply chain management (UCC)\n* B'tech procurement management (TTU)\n* International Diploma Stores management and inventory control (CIC - UK)\n* Diploma Supply chain management (ICM - UK)\n* HND Marketing (CCTU)\nProfessional Qualifications \n* Full Chartered Member of GIPS",
    ],
    image: "/media/2022/05/99A4942.jpg",
  },
  'emmanuel-boateng': {
    name: "Mr. Emmanuel Boateng",
    email: "e.boateng@fosco.edu.gh",
    phone: "0243763387",
    bio: [
      "Mr. Emmanuel Boateng \nLecturer, Languages Department",
      "Mr. Emmanuel Boateng aspire to train teachers for them to be able to fit into the contemporary society.",
      "Academic Qualifications \n-Mphil in Applied Linguistics \n-B.Ed Ghanaian Language",
      "Professional Background \nBefore joining Foso College of Education, Mr. Boateng started his teaching career from the Junior High School through to the Senior High School. There I mentored a lot of a lot of newly qualified teachers. At here in FOSCO, I teach language courses such as Morphology, Linguistics, Oral literature, Creative Writing, Methods of teaching Gh. Language, Essay Writing, Comprehension and Summary writing as well Translation practice. \nMy professional interest include, classroom assessment, teacher mentorship as well as inclusive education",
    ],
    image: "/media/2022/07/99A4823-e1658938144711.jpg",
  },
  // TODO: photographs still to be supplied by the College.
  'dzifa-amedzome': { image: '/media/staff/dzifa-amedzome.jpg', name: 'Mrs. Dzifa Amedzome' },
  'prosper-avea': {
    name: "Mr. Prosper Avea Avea",
    email: "p.avea@fosco.edu.gh",
    phone: "0243309379",
    bio: [
      "Prosper Avea Avea is a Senior Administrative Assistant in the Quality Assurance Unit at Foso College of Education, bringing over nine years of combined experience in institutional quality assurance, academic administration, project management, and stakeholder engagement. \nIn his current role, he coordinates institutional self-assessment and quality audit exercises, administers the College’s Internal Quality Assurance (IQA) framework, and prepares regulatory returns for the Ghana Tertiary Education Commission (GTEC) and the affiliating university. He also analyses academic performance indicators and course evaluation data to support decision-making by Management and the Academic Board. Within the College, he serves on the Examination Committee. \nPrior to joining Foso College of Education, he served as Projects and Fundraising Manager at TEERE and managed a women’s economic empowerment initiative with Plan International Ghana, leading multi-district research, advocacy, grant management, and community livelihood programmes. \nEducation & Research\n• MA in Development Studies – University of Ghana, Legon\n• BA in Political Science and Linguistics – University of Ghana, Legon\n• Selected Publication: Co-author of \"The Absence of a Disability Measurement System in the Disbursement of the District Assembly Common Fund for Persons with Disabilities in Ghana: How the Most Vulnerable Are Denied Access\" (Review of Disability Studies: An International Journal, 2019).\nContact\n• Email: p.avea@fosco.edu.gh\n• LinkedIn: linkedin.com/in/prosper-avea-avea-94a436110",
    ],
    image: '/media/staff/prosper-avea.jpg',
  },

  // Languages
  'richard-morrison': { name: 'Mr. Richard Morrison', image: '/media/2022/05/99A5140-Recovered.jpg' },
  'leticia-asamoah': {
    name: "Ms. Leticia Asamoah",
    email: "leticia.asamoah@fosco.edu.gh",
    phone: "0243164408",
    bio: [
      "Ms Leticia Asamoah, a lecturer, Department of languages\nAcademic qualification\nM.phil Applied Linguistics\nB ed in GH. Lange.\nShe taught at Apam SHS before joining Fosco. She is currently the Head of GH. Language unit. She handles courses including, phonology of GH. Lang. Writing techniques, the use of GH. Lang. Asamoah a medium of instructions",
    ],
    image: "/media/2022/05/99A4903-e1658669941230.jpg",
  },
  'fiifi-kennedy': { name: 'Mr. Fiifi Kennedy', image: '/media/2022/05/99A5282.jpg' },
  'ruby-jecty': { name: 'Ms. Ruby Jecty', image: '/media/2022/05/99A4832-e1659524443981.jpg' },
  'jerome-nketsiah': {
    name: "Dr. Jerome Nketsiah Jnr",
    email: "j.nketsiah@fosco.edu.gh",
    phone: "+233542016437",
    bio: [
      "Dr. Jerome Nketsiah is a Lecturer and the Head of the Languages Department at Foso College of Education. He holds a PhD in Curriculum and Teaching from the University of Cape Coast UCC), an MPhil in Ghanaian Language Studies from the University of Education, Winneba, and a BA in Ghanaian Language and Religion and Human Values from UCC.\nHis research centres on Ghanaian language pedagogy, foundational literacy, early childhood education and curriculum studies, with further interests in literacy in special education and educational leadership. He has published in reputable peer-reviewed journals on topics including language policy, linguistic insecurity, language shift, and the teaching of Ghanaian languages. He is a member of an international consortium to strengthen the capacity of early childhood education and care teachers.\nDr. Nketsiah is an Editor of the Journal of Early Childhood Development and Education and a reviewer to several peer reviewed Journals. He has been trained in early grade reading data analysis at the University of Cape Town and in research writing and grant development through programmes run by the REAL centre at the University of Cambridge and Education Sub-Saharan Africa (ESSA). He facilitates at national and international forums on foundational learning and mentors student researchers.",
    ],
    image: "/media/2022/07/99A5146-e1658937962845.jpg",
  },
  'faustina-nana-taylor': {
    name: "Ms. Faustina Nana Fosua Taylor",
    email: "f.taylor@fosco.edu.gh",
    phone: "0541240119",
    bio: [
      "Ms. Taylor, a lecturer from the Language Department, Fante unit focuses on helping train teachers who are not only professional in books and papers but also productive on their field of profession. \nShe holds Bachelor of Art (Fante Education), an MPhil in Ghanaian Language Studies and currently pursuing a PhD in the same area specializing in Linguistics. \nBefore joining Foso College of Education, Ms. Taylor taught at different levels of education: primary, J. H s. and S. H. S. Here, she teaches courses from the department, and also carry on every responsibility assigned to her by the S. T. S office, management, supervise project works among others.",
    ],
    image: "/media/2022/07/99A4826-e1658938027466.jpg",
  },

  // Creative Arts
  'bismark-johns-ntsiful': { name: 'Mr. Bismark Johns Ntsiful', image: '/media/2022/06/99A4965.jpg' },
  'anthony-yawson': { name: 'Mr. Anthony Yawson', image: '/media/2022/05/99A5201-e1658680145205.jpg' },

  // Social Sciences
  'george-ampem-darko': {
    name: "Mr. George Ampem-Darko",
    email: "georgeampemdarko51@gmail.com",
    phone: "0547460812/0",
    bio: [
      "George Ampem-Darko's \nLecturer, Social Science Department\nAcademic Qualifications.\nM. Phil in Social Studies (University of Education, Winneba)\nB. Ed. in Social Studies (University of Education, Winneba)\nProfessional Background \nBefore joining Foso College of Education, Mr. Ampem-Darko taught Social Studies at the Senior High School level. At FOSCO, his work focuses on facilitating lessons, guiding student-teachers during their internship. His professional interests include classroom assessment, mentoring student-teachers and inclusive education. His research areas include assessment, gender mainstreaming and environmental awareness and sustainability.",
    ],
    image: "/media/2022/06/99A5143-Recovered.jpg",
  },
  'john-paul-annan': { name: 'Mr. John Paul Annan', image: '/media/2022/06/99A5128-Recovered.jpg' },
  'robert-mensah': {
    name: "Mr. Robert Mensah",
    email: "r.mensah@fosco.edu.gh",
    phone: "0245998333",
    bio: [
      "Robert Mensah is an Assistant Lecturer in the Religious and Moral Education (RME) Unit of the Department of Social Sciences at Foso College of Education, Assin Foso, Ghana. He teaches African Traditional Religion (EBS 128), Religious Experience of Humankind (EBS 138), Curriculum Studies in RME (EBS 246), Environmental Ethics (EBS 294), African Traditional Religion and Health Management (EBS 375), Islamic Studies (EBS 340), and Methods of Teaching RME (EBS 324).",
      "His work focuses on teaching and assessing student teachers, supporting them with lesson planning, helping them integrate contemporary pedagogies into RME, and supervising project work, teaching practice, and Supported Teaching in Schools (STS).",
      "Robert was a member of the BRIDGE Project, a collaboration between Kwame Nkrumah University of Science and Technology (KNUST) and RWTH Aachen University, which concluded in 2026. Through the project, he attended a week-long capacity-building workshop at RWTH Aachen University in November 2024 and completed a three-month academic stay there from April to July 2025.",
      "Since July 2025, he has served as Acting Head of the Department of Creative Art. He is also a member of the Supported Teaching in Schools Committee, the Assessment and Examination Committee, and the Development Committee for the 2025/2026 academic year. Previously, he served as Acting Head of the RME unit during the 2024/2025 academic year and as Academic Counsellor in the unit during the 2021/2022 and 2022/2023 academic years.",
      "Robert is a PhD candidate in the Department of Religion and Human Development at KNUST in Kumasi, Ghana. He holds an MPhil and a BA in Religious Studies from KNUST, as well as a Teacher’s Certificate ‘A’ from St. Joseph’s College of Education, Bechem, Ghana.",
      "From 2006 to 2011, Robert taught at Ibrahimyya Islamic Basic School in Pokukrom, Mankranso South-East, where he also served as Acting Headteacher. He taught at Gowrie Senior High Technical School in the Upper East Region from 2015 to 2020, and at Yaa Asantewaa Girls’ Senior High School in Tanoso, Kumasi, from September 2020 to May 2021. He joined Foso College of Education in 2021.",
    ],
    image: "/media/2022/06/99A4876.jpg",
  },
  'juliana-ekuban': { name: 'Ms. Juliana Ivy Araba Ekuban', image: '/media/2022/06/99A4852-e1658669545294.jpg' },
  'ibrahim-inusah': { name: 'Mr. Ibrahim Inusah', image: '/media/2022/05/99A5166.jpg' },

  // Mathematics & ICT
  'george-yeboah-mensah': { name: 'Mr. George Yeboah Mensah', image: '/media/2022/07/99A4940-e1658673231416.jpg' },
  'john-mensah': {
    name: "Mr. John Mensah",
    email: "j.mensah@fosco.edu.gh",
    phone: "0243732239",
    bio: [
      "Mr. John Mensah is an Assistant Lecturer in the Department of Mathematics and ICT at Foso College of Education in Assin Foso and a specialist in mathematics education. He is a dedicated, results-oriented teacher educator with more than eighteen years of progressive experience across basic, secondary, and tertiary education in Ghana. He holds a Master of Philosophy (M.Phil.) in Mathematics Education, a Bachelor of Education (B.Ed.) in Mathematics from the University of Education, Winneba, and a Teacher’s Certificate A (3-Year Post-Secondary) from Komenda College of Education. He specializes in preparing pre-service teachers using modern, learner-centered pedagogical approaches aligned with the Ghana National Teachers’ Standard (NTS). \nAt Foso College of Education, Mr. Mensah teaches and facilitates general and elective courses including Geometry, Statistics and Probability, Calculus, Methods of Teaching Mathematics, Algebra, Trigonometry, and Vectors and Mechanics. He is involved in assessing and evaluating pre-service teachers in internal examinations and in preparing them for external assessment. \nBeyond lecture room instruction, he actively supervises Supported Teaching in Schools (STS) practicums, mentors student teachers on action research projects, and serves as an academic advisor. He engages in Continuing Professional Development (CPD) and extension services by contributing to capacity building for in-service teachers, participating in departmental and college administration, serving on committees, and rendering community or national service as assigned by college leadership.\nMr. Mensah research interests center on mathematics teaching and learning, pedagogical integration of ICT, and continuous professional development, with twelve (12) peer-reviewed publications. He has participated in and facilitated conferences and workshops. \nBefore joining Foso College of Education, Mr. Mensah served with the Ghana Education Service (GES) as a Junior High School (JHS) teacher, teaching Mathematics, and was involved in committee duties and school administration.",
    ],
    image: "/media/2021/12/99A4899-e1658672474317.jpg",
  },
  'doris-baah': { name: 'Ms. Doris Baah', image: '/media/2021/12/99A4956-e1658672363927.jpg' },
  'charles-yankson': { name: 'Mr. Charles Yankson', image: '/media/2022/07/99A4909-e1658672781101.jpg' },
  'mary-acquah': { name: 'Ms. Mary Acquah', image: '/media/2022/07/99A4813-e1658674383896.jpg' },
  'michael-biney-quansah': { name: 'Mr. Michael Biney Quansah', image: '/media/2022/07/99A4814-e1658674125818.jpg' },
  'gabriel-ansah': {
    name: "Mr. Gabriel Ansah",
    email: "g.ansah@fosco.edu.gh",
    phone: "0509504569",
    bio: [
      "Gabriel Ansah",
      "Head, Mathematics and ICT Department",
      "Gabriel Ansah is the Head of Department for Mathematics and ICT and a Teacher Educator at Foso College of Education, Assin Fosu, where he has served since 2009 to date.",
      "He is a constructivist teacher who believes that learners do not just receive knowledge, they actively build it through experience, reflection, discussion and practice.",
      "As a constructivist teacher educator, he puts the learner at the centre of lessons, builds on prior knowledge, uses real-life experiences, acts as a facilitator and promotes collaboration.",
      "He has served as Project Lead and Technical Lead for the TESSA (Teacher Education in Sub-Saharan Africa) Project at Foso College of Education, as ICT Coordinator and Head of ICT Unit, as Department Secretary and as Academic Counsellor.",
      "He has served on the following committees: ICT Representative on the Quality Assurance Unit, Member of the Time Table Committee and Secretary of the ICT Committee. He is also the President of the Colleges of Education Teachers Association of Ghana (CETAG - FOSCO Local).",
      "He holds an MSc in Information Technology from Kwame Nkrumah University of Science and Technology, a http://B.Ed in Information Technology from University of Education, Winneba - Kumasi Campus, and a Certificate in Network Essentials from IPMC, and is currently pursuing a PhD in Curriculum and Teaching in ICT at the University of Cape Coast.",
    ],
    image: "/media/2022/07/99A4963-e1658674679638.jpg",
  },

  // Science
  'judith-asabil': {
    name: "Ms. Judith Asabil",
    email: "j.asabil@fosco.edu.gh",
    phone: "0244978141",
    bio: [
      "Ms Judith Asabil \nLecturer at the Science Department with undergraduate and postgraduate qualifications in Science Education both awarded by the University of Cape Coast, Ghana.",
      "Professional Background \nHer professional experience spans science teaching at both basic and tertiary levels. She perrviously taught science in basic schools and currently serves as a lecturer the department of science at Foso College of Education. \nHer academic and professional interest include science pedagogy, teacher education, curriculum development, educational research and teacher professional development. She is committed to promoting effectiveee science teaching and preparing student-teachers for professional practice.",
    ],
    image: "/media/2022/07/99A4892-e1658678685277.jpg",
  },
  'francis-quansah': {
    name: "Mr. Francis Quansah",
    email: "f.quansah@fosco.edu.com",
    phone: "0244934634",
    bio: [
      "MPhil (Science Education, MEd. Science Education, BEd.Science ,",
    ],
    image: "/media/2022/05/99A4933-e1658677529778.jpg",
  },
  'assafuah-drokow': { name: 'Dr. A. Assafuah-Drokow', image: '/media/2022/07/99A4885-e1658678046467.jpg' },
  'michael-kofi-annan': { name: 'Mr. Michael Kofi Annan', image: '/media/2022/07/99A4913-e1658678621564.jpg' },
  'victoria-adu-abrefa': { name: 'Ms. Victoria Adu-Abrefa', image: '/media/2022/07/99A4925-e1658679089481.jpg' },
  'solomon-essel-sam': { name: 'Mr. Solomon Essel Sam', image: '/media/2022/07/99A4880-e1658679625232.jpg' },
  'charles-appiah': { name: 'Mr. Charles Appiah', image: '/media/2022/07/99A4888-e1658679847147.jpg' },
  'isaac-asare': {
    name: "Mr. Isaac Asare",
    email: "i.asare@fosco.edu.gh",
    phone: "0243948604",
    bio: [
      "Mr Isaac Asare \nLecturer, Science Department\nAcademic Qualifications\nBEd, MEd, MPhil(Science Education) from University of Education,Winneba\nProfessional Background \nMr Isaac Asare teaches biology, Instructional Methods in Science and also supervised students' Practicum.\nCurrently, he is the coordinator for Professional Development, Research and International Relations.",
    ],
    image: "/media/2022/05/asare2.jpg",
  },

  // Vocational Skills
  'comfort-arthur': { name: 'Ms. Comfort Arthur', image: '/media/2022/05/99A5152-Recovered-Recovered-e1658680557136.jpg' },
  'edger-stephen-boadi': { name: 'Mr. Edger Stephen Boadi', image: '/media/2022/07/99A4861-e1658680848407.jpg' },
  // Photograph still to be supplied by the College.
  'komasi': { image: '/media/staff/komasi.jpg',
    name: "Ms. Sophia Komasi",
    email: "s.komasi@fosco.edu.gh",
    phone: "0241340002",
    bio: [
      "Ms. Sophia Komasi\nAssistant Lecturer, Vocational Education Department\nMs. Sophia Komasi is passionate about equipping future educators with relevant practical skills and knowledge in Food and Nutrition.\nAcademic Qualifications\n● MPhil in Food and Nutrition, University of Cape Coast\n● B.Ed. in Home Economics (Food and Nutrition), University of Cape Coast\nProfessional Background\nBefore joining Foso College of Education, she worked as a Nutrition Coordinator for several years, gaining experience in nutrition-related interventions, community nutrition, and the promotion of healthy dietary practices.\nAt FOSCO, she teaches Food and Nutrition-related courses, emphasising the application of nutrition and food science principles to real-life situations. Her professional interests include public health nutrition, maternal and child nutrition, food safety, and meal planning.",
    ],
  },

  // Education Studies
  'kennedy-boe-doe': { name: 'Mr. Kennedy Boe-Doe', image: '/media/2022/07/99A5160.jpg' },
  'mabel-anane': {
    name: "Ms. Mabel Anane",
    email: "mabanane72@gmail.com",
    phone: "0243526252",
    image: "/media/2022/07/99A4896-e1658676026172.jpg",
  },
  'sylvester-tenkorang': {
    name: "Dr. Sylvester Tenkorang",
    email: "s.tenkorang@fosco.edu.gh",
    phone: "0240742808",
    bio: [
      "Dr. Sylvester Tenkorang\nLecturer, Education Department",
      "Dr. Sylvester Tenkorang's work focuses on helping students and young people in the area of academic, personal-social and career adjustment and development.",
      "Academic Qualifications\nPhD Guidance and Counselling\nMphil Guidance and Counselling\nBsc Psychology",
      "Professional Background\nDr. Tenkorang has worked as a tutor at the College of Distance Education, UCC, an adjunct Lecturer at the Presbyterian University Ghana and the Ghana Baptist University College before moving to Foso College of Education. At FOSCO, he teaches courses in Education Studies and works as the College Counsellor. He has helped in preparing course materials for Introduction to Guidance and Counselling. His professional interests include student and young adult concerns and adjustment in schools.",
    ],
    image: "/media/2022/07/99A4867-e1658676352675.jpg",
  },

  // Additional staff supplied in the November 2026 website update form.
  'george-kwame-twum': {
    name: "Mr. George Kwame Twum",
    email: "georgekt92@gmail.com",
    phone: "0547078123",
    bio: [
      "I was teaching at Enyen Maim Methodist primary school.",
    ],
  },
  'nathaniel-adams': { image: '/media/staff/nathaniel-adams.jpg',
    name: "Mr. Nathaniel Adams",
    email: "n.adams@fosco.edu.gh",
    phone: "0200660680",
    bio: [
      "Mr. Nathaniel Adams.\nHuman Resource Officer My work focuses on human resource activities of Foso College of Education on both academic and non--academic staff. \nAcademic Qualification\nMBA in Human Resoiurces Management (on-going) - UCC\nBachelor's Degree in Management - UCC\nHND in Marketing - Takoradi Technical University",
      "Professional Background\nPrior to joining Foso College of Education I worked as Human Resources Assistant at Contracta Construzioni Italia. Worked with Vodafone Ghana Limited as one of the Business Develpment Managers in their Business Solutions in Takoradi. Board member and current Director of Comfort Academy. CEO of DebNat Business Hub.",
    ],
  },
  'juliet-yeboah-okyere': {
    name: "Ms. Juliet Yeboah Okyere",
    email: "j.okyere@fosco.edu.gh",
    phone: "0245280729",
    bio: [
      "Juliet Yeboah Okyere (Estate Officer) holds a Master of Science in Project management from Kwame Nkrumah University of Science and Technology and Bachelors degree in Rural and Community Development from Presbyterian University Ghana. Before joining Foso College of Education, Juliet worked as Labour Intensive Public Works Assistant with Ghana Productive Safety Net Project under the Ministry of Local Government.",
    ],
  },
  'richard-mensah': {
    name: "Mr. Richard Mensah",
    email: "richard.mensah@fosco.edu.gh",
    phone: "0552518265",
    bio: [
      "Mr. Richard Mensah",
      "Senior Administrative Assistant - Operations",
      "Academic Qualifications",
      "BSc. Psychology",
      "Personal Background",
      "As a Senior Administrative Assistant, Mr. Richard Mensah is in charge of Operations at Foso College of Education, with experience in administrative management, institutional operations, organizational coordination and committee administration. He plays an active role in supporting the College's administrative and operational functions, with a commitment to efficiency, accountability and institutional development. He is dedicated to continuous professional development and has a keen interest in public administration, governance and organizational development.",
    ],
  },
  'joseph-patrick-mensah': {
    name: "Mr. Joseph Patrick Mensah",
    email: "p.mensah@fosco.edu.gh",
    phone: "0591045840",
    bio: [
      "Mr. Joseph Patrick Mensah\nGrounds and Sanitation Officer, Estate",
      "My work focuses on Landscaping and environmental serenity",
      "Academic Qualifications\nMsc. Soil Science [National University of Lesotho]\nPGDTLHE [University of Education Winneba]\nBSc. Agriculture Science [Kwame Nkrumah University of Science &Technology ]",
      "Professional Background \nBefore joining Fosco, I was a Research and Laboratory Assistant at FAO, Lesotho where I audit farms and also run Laboratory analysis on the biophysicochemical properties of the soil and write reports. At Fosco, I ensure quality landscaping designs and good sanitation practices to enhance environmental serenity for Teaching and Learning.\nMy reseach and professional interest include: waste management and recycling, Agriculture productivity and sustainability. Agriculture Education, Environmental engineering, Risk Assessment.",
    ],
  },
  'hannah-wiafe': { image: '/media/staff/hannah-wiafe.jpg',
    name: "Ms. Hannah Wiafe",
    email: "h.wiafe@fosco.edu",
    phone: "0241207920",
    bio: [
      "Ms. Hannah Wiafe",
      "Administrative Assistant, Registry",
      "Ms. Hannah Wiafe's work focuses on helping the smooth running of College's daily administrative activities.",
      "Academic Qualifications\n● MBA in Human Resource Management (UCC)\n● BSc in Procurement and Supply Chain Management(UEW)\n● Diploma in Business Studies in Secretarial (Archbishop Porter Girls' Polytechnic, Elmina)",
      "Professional background\nMs. Hannah Wiafe joined the College in 2020 after succesful completion of her National Service at the College. At FOSCO her roles involves providing office support, handling correspondence and assisting management, lecturers, staff and students",
    ],
  },
  'augustine-kwakye': { image: '/media/staff/augustine-kwakye.jpg',
    name: "Mr. Augustine Kwakye",
    email: "augustinekwakye633@yahoo.com",
    phone: "0243102305",
    bio: [
      "Augustine Kwakye \nFinance Department \nAugustine Kwakye's work focuses on assisting the Finance officer on day today activities of the College.",
      "Academic Qualification:\n. Bachelor of Commerce \n. MBA ( Business Administration)\n. MBA ( Accounting)\nI was then finance officer at the Foso College of Education and a lot of development was made such as road network, car park and College hostel now converted into lectures offices . Again, students were performing excellent when it comes to academics.",
    ],
  },
  'kasim-smith': {
    name: "Mr. Kasim Smith",
    email: "k.smith@fosco.edu.gh",
    phone: "0546200002",
    bio: [
      "BRIEF PROFESSIONAL PROFILE\nMR. KASIM SMITH\nLecturer, Vocational Skills Department, Foso College of Education\nMr. Kasim Smith is a Lecturer in the Vocational Skills Department at Foso College of Education, Ghana. His teaching and academic interests focus on Family Resource Management, Home Economics, Family Studies, Housing and Housing Management, and Technical and Vocational Education and Training (TVET). He is passionate about teacher education, student development, research, and equipping students with practical knowledge and competencies for personal, professional, and societal development.\nAcademic Qualifications\n• Ph.D. in Family Ecology and Resource Management (Ongoing), University of Cape Coast.\n• M.Phil. in Family Resource Management, University of Cape Coast.\n• B.Ed. in Home Economics, University of Cape Coast.\nProfessional Background\nBefore joining Foso College of Education in October 2026, Mr. Smith served as a Course Facilitator at the University of Cape Coast's College of Distance Education, facilitating undergraduate courses through face-to-face and online sessions. Additionally, he served as Subject Teacher at New Nsutam Senior High Technical School, where he taught Management in Living and Food and Nutrition.\nAt Foso College of Education, he teaches courses including Sociology of the Family, Issues in Family Finance, Principles of Housing and Housing Management, Introduction to Family Resource Management, Housing and Home Improvement, Foundations of TVET, Entrepreneurship and Small Business Management, and Curriculum Studies in Home Economics, among others. His teaching focuses on developing students' understanding of family systems, resource management, financial decision-making, housing, entrepreneurship, and vocational education.\nHis research interests include Family Studies, Family Finance, Resource Management, Home Economics, Educational Leadership, Housing, College Students' Well-being, and Entrepreneurship. He has co-authored scholarly publications on the influence of the physical features of housing environments on students' residential satisfaction and the determinants of savings and investment practices among rural women in Ghana.",
    ],
  },
  'prosper-yao-agbezuge': {
    name: "Mr. Prosper Yao Agbezuge",
    email: "p.agbezuge@fosco.edu.gh",
    phone: "0245457200",
    bio: [
      "Mr. Prosper Yao Agbezuge",
      "Principal Assistant Transport Officer",
      "Prosper Yao Agbezuge's work focuses on all the vehicles in the college, allocation of vehicle to the drivers, maintenance of the school vehicles, and advice management on transportation issues",
      "Academic Qualifications \n . M TECH in Automotive Engineering ( Ho Tech. University)\n . B TECH in Automotive Engineering ( KNUST )\n . Diploma in Education. ( Winneba )\n . HND. ( Ho Tech. University)",
      "Before joining Foso College of Education, I taught at Kpando Technical Institute in Automotive department, both practical and theory. Also practice in the automobile industry for more than two decades",
    ],
  },
  'josephine-kwaw': {
    name: "Ms. Josephine Kwaw",
    email: "j.kwaw@fosco.edu.gh",
    phone: "0545822459",
    bio: [
      "Josephine Kwaw\nLecturer, Foso College of Education\nAcademic Qualification\nPhD in Literature in English: Ongoing- UCC\nM.Phil in Literature in English- UCC\nMA in English Language- UCC\nB.Ed English Language- Valley View",
      "Professional Background\nJosephine Kwaw is an experienced educationist with 26 years of teaching experience in English Language at the pre-tertiary level and 8 years of teaching experience at the tertiary level. She is currently a Lecturer at Foso College of Education, where she teaches English Language and Literature in English. Her professional experience reflects a sustained commitment to language education, literary scholarship, and the development of learners’ critical and analytical competencies.\nHer research interests lie in gender and literary studies, with particular emphasis on feminist literary criticism, gender representation, and women’s experiences. As a feminist scholar, she interrogates the representation and positioning of women in society and literature while advocating women’s agency, emancipation, and empowerment. Her broader scholarly commitment is to contribute to conversations that challenge gender inequalities and advance the visibility, voices, and experiences of women.",
    ],
  },
  'daniel-korankye-aboah': {
    name: "Mr. Daniel Korankye Aboah",
    email: "d.aboah@fosco.edu.gh",
    phone: "0241984491",
    bio: [
      "PROFESSIONAL PROFILE",
      "I am a dedicated education professional with a strong academic background and experience in both secondary and tertiary education. I hold a Bachelor of Education degree in Social Science Education, with specialisations in Economics and Geography, as well as a Master of Philosophy (MPhil) in Measurement and Evaluation.",
      "I began my teaching career at St. Augustine’s College, where I served for four years before transitioning to Foso College of Education, where I currently contribute to teaching, teacher preparation, and professional development.",
      "My academic and professional interests include educational measurement and evaluation, educational assessment, curriculum development, teacher education, educational research, and effective pedagogical practices.",
      "I am passionate about improving educational quality through evidence-based assessment practices, effective teaching and learning, and the preparation of competent and reflective teachers. I am also committed to continuous professional development, research, and institutional advancement.",
    ],
    image: '/media/staff/daniel-korankye-aboah.jpg',
  },
  'elizabeth-asamoah': {
    name: "Ms. Elizabeth Asamoah",
    email: "e.asamoah@fosco.edu.gh",
    phone: "0543522250",
    bio: [
      "Elizabeth Asamoah",
      "Lecturer, Creative Arts Department",
      "Elizabeth Asamoah’s work focuses on music education, practical music instruction, student teacher development and the exploration of indigenous African musical traditions.",
      "Academic Qualifications",
      "- Master of Philosophy in Music Education\n- Bachelor of Arts in Music Education",
      "Professional Background",
      "At Foso College of Education, Elizabeth Asamoah teaches Performing Arts, supports student teachers in developing practical and pedagogical music skills, and promotes culturally responsive approaches to music education. Her professional and research interests include music pedagogy, indigenous African music, music theory and the transmission of traditional musical knowledge.",
    ],
    image: '/media/staff/elizabeth-asamoah.jpg',
  },
  'razak-adamu': {
    name: "Mr. Razak Adamu",
    email: "r.adamu@fosco.edu.gh",
    phone: "0541367673",
    bio: [
      "Mr. Razak Adamu \n Lecturer, Science Department",
      "Academic Qualifications\n- Master of Philosophy (MPhil) in Physical Education \n- Bachelor of Science (BSc) in Physical Education",
      "Professional Background\nHe has professional experience in teaching Physical Education at the senior high school level, having served as a Physical Education teacher at Edinaman Senior High School, Elmina. He is currently a Lecturer in the Science Department at Foso College of Education, Assin Fosu. His academic and professional interests include curriculum and pedagogy, teacher education, physical activity, and sports development. He is also actively engaged in academic research and scholarly publications in Physical Education and related fields.",
    ],
  },
  'bimpine-augustine': {
    name: "Mr. Bimpine Augustine",
    email: "a.bimpine@fosco.edu.gh",
    phone: "0249038076",
    bio: [
      "Mr.Bimpine Augustine \nLecturer, Science department \nAcademic Qualifications \nBSC physical education \nMPhil Physical education \nProfessional Background \nHe has professional experience in teaching physical education at senior high school level, Heaving severed as physical education teachers at Ahafoman SHTS in Goaso.currently a lecturer in science department at Foso college of Education. His academic and professional interest is in Exercise science and nutrition and mentoring of students.",
    ],
  },
  'emmanuel-adjei': {
    name: "Mr. Emmanuel Adjei",
    email: "e.adjei@fosco.edu.gh",
    phone: "0543535312",
    bio: [
      "Mr. Emmanuel Adjei\nLecturer Foso college of Education\nDepartment of Education Studies.\nInvolved in teaching course like Research Methods in Education, Educational Statistics, principle and Practice of Education, and. History and Development of Education in Ghana.",
      "Other duties:\nSupervises undergraduates students project work, teaching practice and finally STS.",
      "Office holding positions\nEssah Hall master....current.\nAcademic Counselor... From 2025- 2026.",
      "QUALIFICATION:\n1. MPHIL (Measurement and Evaluation) at University of Cape Coast\n2. Bachelor of Psychology and Foundations of Education (Mathematics Major) at University of Cape Coast\n3. Diploma in Basic Education at Accra College of Education",
      "Before FOSCO\nGES- I was a Methematict teacher at Mankessim Method 'A 'Basic school(JHS) in the Mfantseman Municipality where I doubled as the the curriculum Lead for the school from 2022-2024. I was the vice chairman for GNAT, for Mankessim Local.",
      "and also a teacher at Ekumfi district,( Dunkwa Abonstsen Basic School), I taught Mathematics, Science, ICT, a curriculum Lead for the school. At the district level, I was the Trainer of Trainers for the district who attends workshops and train teachers in the district on issues involving change of curriculum, and other policies in Mathematics.",
    ],
    image: '/media/staff/emmanuel-adjei.jpg',
  },
  'susana-danso-mensah': {
    name: "Ms. Susana Danso Mensah",
    email: "s.mensah@fosco.edu.gh",
    phone: "0249981266",
    bio: [
      "Ms. Susana Danso Mensah\nLecturer, Department of Mathematics and ICT\nProfile Summary\nMs. Susana Danso Mensah is a dedicated Mathematics educator whose work focuses on research and supporting student teachers in lesson planning, assessing pupil learning, and reflecting on classroom practice to enhance teaching effectiveness.\nAcademic Qualifications\n• M.Phil. in Mathematics Education, University of Cape Coast, 2021\n• B.Ed. in Mathematics Education, University of Cape Coast, 2017",
      "Professional Experience\nPrior to joining Foso College of Education, Ms. Mensah taught at both the Junior High School and Senior High School levels. She taught at Amamoma Junior High School in Cape Coast, Winneba Senior High School, and Mfantsipim Senior High School, where she also mentored newly qualified teachers.",
      "Since joining Foso College of Education (FOSCO), she has taught courses in Mathematics Education and supervised student teachers during their school placements. She has published one journal article and has two additional articles currently at the acceptance stage for publication.",
      "Ms. Mensah has contributed significantly to teacher education through the development of a lesson observation guide that enables supervisors to provide constructive and targeted feedback to student teachers on their classroom instruction.\nAreas of Professional Interest\n• Inclusive Education\n• Classroom Assessment\n• Teacher Mentoring and Professional Development\n• Student Teacher Supervision\n• Reflective Teaching Practice",
    ],
  },
  'deborah-obiri-asamoah': { image: '/media/staff/deborah-obiri-asamoah.jpg',
    name: "Ms. Deborah Obiri-Asamoah",
    email: "d.obiri-asamoah@fosco.edu.gh",
    phone: "0549005642",
    bio: [
      "Ms. Deborah Obiri-Asamoah \nSenior Domestic bursar, Kitchen Department \nMs Deborah Obiri-Asamoah works together with cooks and pantry men as a supervisor to help to prepare quality meals for students and also prepares meals for the institutional programs that held on campus.",
      "Academic Qualifications \n1. Btech in Hospitality Management \n2. HND in Hospitality Management",
      "Professional Background \nBefore joining Foso college of Education, Ms Deborah was once a national service personnel at FOSCO, who worked as assistant to the head of College matron for preparing requisitions ,and preparing meals for staff and students.After the national service I then work with the institution as a causal worker for year. And then enrolled on a payroll from 2020 till date as staff member at the college.",
    ],
  },
};

/** A list entry: who, in what role, and (optionally) which unit or department. */
const at = (id, role, unit) => ({ id, role, unit });

/** The current Principal, whose profile leads the Principal Officers page. */
export const PRINCIPAL_ID = 'dandy-george-dampson';

export const MANAGEMENT = [
  at(PRINCIPAL_ID, 'Principal'),
  at('regina-sally-maison', 'Vice Principal'),
  at('kwabena-kyereme', 'Acting Finance Officer'),
  at('ebenezer-takyi-danquah', 'Internal Auditor'),
  at('george-ampem-darko', 'Students’ Affairs'),
  at('dzifa-amedzome', 'College Librarian'),
  at('assafuah-drokow', 'Quality Assurance'),
  at('prosper-avea', 'Deputy, Quality Assurance'),
];

/**
 * Governing Council seats. Names are still to be supplied by the College:
 * give each seat an `id` from PEOPLE (or a `name`) as members are confirmed.
 */
const seat = (key, role, name = 'Name to be confirmed') => ({ id: `council-${key}`, name, role });
export const COUNCIL = [
  { id: 'council-chair', role: 'Chairperson' },
  at(PRINCIPAL_ID, 'Principal (Member)'),
  seat('university', 'Representative, University of Cape Coast'),
  seat('gtec', 'Representative, Ghana Tertiary Education Commission'),
  seat('lecturers', 'Representative, College Lecturers'),
  seat('staff', 'Representative, Non-Teaching Staff'),
  seat('alumni', 'Representative, Alumni Association'),
  seat('students', 'Representative, Students’ Representative Council'),
];

/** A head of unit whose name the College has yet to confirm. */
const unitHead = (key, role) => ({ id: `unit-${key}`, name: 'Name to be confirmed', role });

export const OFFICERS = [
  at('kwabena-kyereme', 'Acting Finance Officer'),
  at('ebenezer-takyi-danquah', 'Internal Auditor'),
  at('michael-brewu-mensah', 'Procurement Officer'),
  at('eddie-essel-dadzie', 'IT Officer'),
  at('jonathan-lord-sam', 'Stores Officer'),
  at('emmanuel-boateng', 'Assessment Officer'),
  // TODO: names and photographs of these heads of unit still to be supplied by the College.
  at('nathaniel-adams', 'Human Resource Officer'),
  unitHead('maintenance', 'Head of Maintenance'),
  unitHead('security', 'Head of Security'),
  at('joseph-patrick-mensah', 'Grounds and Sanitation Officer'),
  unitHead('kitchen', 'Head of Kitchen'),
];

/** Teaching staff by department, Head of Department first. Education Studies leads the page. */
export const TEACHING_STAFF = [
  {
    department: 'Education Studies Department',
    href: '/education-department',
    members: [
      at('sylvester-tenkorang', 'Head of Department'),
      at('regina-sally-maison', 'Lecturer, Education Studies'),
      at('kennedy-boe-doe', 'Lecturer, Education Studies'),
      at('mabel-anane', 'Lecturer, Education Studies'),
      at('daniel-korankye-aboah', 'Lecturer, Education Studies'),
      at('emmanuel-adjei', 'Lecturer, Education Studies'),
    ],
  },
  {
    department: 'Languages Department',
    href: '/languages-department',
    members: [
      at('jerome-nketsiah', 'Head of Department'),
      at('leticia-asamoah', 'Lecturer, Languages'),
      at('fiifi-kennedy', 'Lecturer, Languages'),
      at('ruby-jecty', 'Lecturer, Languages'),
      at('faustina-nana-taylor', 'Lecturer, Languages'),
      at('emmanuel-boateng', 'Lecturer, Languages'),
      at('josephine-kwaw', 'Lecturer, Languages'),
    ],
  },
  {
    department: 'Creative Arts Department',
    href: '/creative-arts-department',
    members: [
      at('robert-mensah', 'Acting Head of Department'),
      at('anthony-yawson', 'Lecturer, Visual Arts'),
      at('elizabeth-asamoah', 'Lecturer, Performing Arts'),
    ],
  },
  {
    department: 'Social Sciences Department',
    href: '/social-sciences-department',
    members: [
      at('john-paul-annan', 'Head of Department'),
      at('george-ampem-darko', 'Lecturer, Social Sciences'),
      at('rebecca-esi-ampofo', 'Lecturer, Social Sciences'),
      at('ibrahim-inusah', 'Lecturer, Social Sciences'),
      at('robert-mensah', 'Assistant Lecturer, Religious and Moral Education'),
    ],
  },
  {
    department: 'Mathematics & ICT Department',
    href: '/mathematics-ict',
    members: [
      at('gabriel-ansah', 'Head of Department'),
      at('george-yeboah-mensah', 'Lecturer, Mathematics'),
      at('john-mensah', 'Assistant Lecturer, Mathematics'),
      at('doris-baah', 'Lecturer, Mathematics'),
      at('charles-yankson', 'Lecturer, Mathematics'),
      at('mary-acquah', 'Lecturer, Mathematics'),
      at('michael-biney-quansah', 'Lecturer, ICT'),
      at('susana-danso-mensah', 'Lecturer, Mathematics'),
    ],
  },
  {
    department: 'Science Department',
    href: '/science-department',
    members: [
      at('francis-quansah', 'Head of Department'),
      at('judith-asabil', 'Lecturer, Science'),
      at('assafuah-drokow', 'Lecturer, Science'),
      at('michael-kofi-annan', 'Lecturer, Science'),
      at('victoria-adu-abrefa', 'Lecturer, Science'),
      at('solomon-essel-sam', 'Lecturer, Science'),
      at('charles-appiah', 'Lecturer, Science'),
      at('isaac-asare', 'Lecturer, Science'),
      at('razak-adamu', 'Lecturer, Physical Education'),
      at('bimpine-augustine', 'Lecturer, Physical Education'),
    ],
  },
  {
    department: 'Vocational Skills Department',
    href: '/vocational-skills-department',
    members: [
      at('komasi', 'Head of Department'),
      at('comfort-arthur', 'Lecturer, Vocational Skills'),
      at('edger-stephen-boadi', 'Lecturer, Vocational Skills'),
      at('kasim-smith', 'Lecturer, Vocational Skills'),
    ],
  },
];

/**
 * Non-teaching staff by unit, Head of Unit first, laid out like the teaching
 * staff. A unit with no members yet still appears, marked as awaiting
 * profiles — add people to PEOPLE above, then list them here with at(id, role).
 */
const HEAD = 'Head of Unit';
export const NON_TEACHING_STAFF = [
  { department: 'Finance', members: [at('kwabena-kyereme', HEAD), at('augustine-kwakye', 'Finance Staff')] },
  { department: 'Audit', members: [at('ebenezer-takyi-danquah', HEAD)] },
  { department: 'Procurement', members: [at('michael-brewu-mensah', HEAD)] },
  { department: 'Stores', members: [at('jonathan-lord-sam', HEAD)] },
  { department: 'Human Resource', members: [at('nathaniel-adams', 'Human Resource Officer')] },
  { department: 'ICT', members: [at('eddie-essel-dadzie', HEAD)] },
  { department: 'Library', members: [at('dzifa-amedzome', HEAD)] },
  { department: 'Maintenance', members: [unitHead('maintenance', HEAD), at('george-kwame-twum', 'Maintenance Staff')] },
  { department: 'Kitchen & Catering', members: [unitHead('kitchen', HEAD), at('deborah-obiri-asamoah', 'Senior Domestic Bursar')] },
  { department: 'Security', members: [unitHead('security', HEAD)] },
  { department: 'Transport', members: [at('prosper-yao-agbezuge', 'Principal Assistant Transport Officer')] },
  { department: 'Grounds & Sanitation', members: [at('joseph-patrick-mensah', 'Grounds and Sanitation Officer')] },
  { department: 'Registry', members: [at('richard-mensah', 'Senior Administrative Assistant, Operations'), at('hannah-wiafe', 'Administrative Assistant')] },
  { department: 'Estate', members: [at('juliet-yeboah-okyere', 'Estate Officer')] },
  { department: 'Quality Assurance', members: [at('assafuah-drokow', HEAD), at('prosper-avea', 'Senior Administrative Assistant')] },
];

/**
 * Staff the College remembers: those who have passed on, and those who have
 * retired. Each list shows on its staff page only once it has someone in it.
 */
export const TEACHING_MEMORIAL = {
  inMemoriam: [at('richard-morrison', 'Former Head of Department, Languages')],
  retired: [
    at('bismark-johns-ntsiful', 'Former Head of Department, Creative Arts'),
    at('juliana-ekuban', 'Lecturer, Social Sciences'),
  ],
};

export const NON_TEACHING_MEMORIAL = {
  inMemoriam: [],
  retired: [],
};

/** Past heads of the College, earliest first. */
export const PAST_PRINCIPALS = [
  { name: 'Mr. R. R. Essah', years: '1965 – 1975' },
  { name: 'Mr. E. A. Graham', years: '1975 – 1980' },
  { name: 'Mr. E. O. Gyarteng', years: '1980 – 1988' },
  { name: 'Rev. Bruce Asare', years: '1988 – 1991' },
  { name: 'Mr. M. A. Kwofie', years: '1991 – 1996' },
  { name: 'Mr. J. S. Ocran', years: '1996 – 1999' },
  { name: 'Mr. J. B. K. Mensah', years: '1999 – 2010' },
  { name: 'Dr. Nana Kwaku Asiedu', years: '2011 – 2018' },
  { name: 'Dr. Anthony Baabereyir', years: '2018 – 2026' },
];

const SECTIONS = [
  { label: 'Key Officers', href: '/management', entries: MANAGEMENT },
  { label: 'Governing Council', href: '/governing-council', entries: COUNCIL },
  { label: 'Head of Units', href: '/officers', entries: OFFICERS },
  ...TEACHING_STAFF.map((group) => ({ label: group.department, href: group.href, entries: group.members })),
  ...NON_TEACHING_STAFF.map((group) => ({ label: group.department, href: '/non-teaching-staff', entries: group.members })),
  { label: 'In Memoriam', href: '/teaching-staff#in-memoriam', entries: TEACHING_MEMORIAL.inMemoriam },
  { label: 'Retired Staff', href: '/teaching-staff#retired', entries: TEACHING_MEMORIAL.retired },
  { label: 'In Memoriam', href: '/non-teaching-staff#in-memoriam', entries: NON_TEACHING_MEMORIAL.inMemoriam },
  { label: 'Retired Staff', href: '/non-teaching-staff#retired', entries: NON_TEACHING_MEMORIAL.retired },
];

/** Every role a person holds across the directory, each with the page it belongs to. */
export function rolesFor(id) {
  const roles = [];
  for (const section of SECTIONS) {
    for (const entry of section.entries) {
      if (entry.id !== id) continue;
      // The same role can appear on both Officers and a unit list; show it once.
      if (!roles.some((r) => r.role === entry.role)) roles.push({ role: entry.role, label: section.label, href: section.href });
    }
  }
  return roles;
}

const normalise = (name = '') => name.toLowerCase().replace(/^(mr|mrs|ms|dr|rev|prof)\.?\s+/, '').replace(/[^a-z]/g, '');
const byName = new Map(Object.entries(PEOPLE).map(([id, person]) => [normalise(person.name), id]));

// Previous names keep archived department cards linked to the updated profiles.
byName.set(normalise("Mr. Kwabena A. Kyereme"), "kwabena-kyereme");
byName.set(normalise("Dr. Jerome Nketsiah"), "jerome-nketsiah");
byName.set(normalise("Ms. Faustina Nana Taylor"), "faustina-nana-taylor");
byName.set(normalise("Mr. Prosper Avea"), "prosper-avea");
byName.set(normalise("Mr. Komasi"), "komasi");

/** Matches a name from archived page content to its directory id, if there is one. */
export const findPersonId = (name) => byName.get(normalise(name));

export const countTeaching = () => new Set(TEACHING_STAFF.flatMap((g) => g.members.map((m) => m.id))).size;
