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
  'dandy-george-dampson': {
    image: '/media/staff/dandy-george-dampson.jpg',
    name: 'Prof. Dandy George Dampson',
    bio: ['Prof. Dampson first came to Foso College of Education as a student teacher. He earned his Teacher Certificate A here in 1996 and returned as Principal after a career spanning basic, secondary, community and university education.'],
    qualifications: [
      'PhD in Educational Administration and Management, University of Northampton, UK (2015)',
      'MA in Education, University of Northampton, UK (2006)',
      'BEd in Primary Education, University of Cape Coast (2002)',
      'Teacher Certificate A, Foso College of Education (1996)',
    ],
    sections: [
      { title: 'Leadership in teacher education', paragraphs: [
        'At the University of Education, Winneba, he served as Dean of the Faculty of Educational Studies and directed the Institute for Teacher Education and Continuing Professional Development. He led the team that mentored 15 affiliated colleges of education.',
        'His team introduced three postgraduate programmes by distance learning, expanded the network to seven study centres and digitised the student internship programme. As Dean, he introduced staff mentoring and faculty seminars.',
      ] },
      { title: 'Research and scholarship', paragraphs: [
        'His doctoral research examined how teachers participate in decisions in basic schools in Ghana’s Central Region. His wider interests include school leadership, teacher empowerment, school improvement and education across cultures.',
        'By 2024, he had published more than 50 papers and books and examined over 70 MPhil and PhD theses for the University of Cape Coast and Methodist University College Ghana.',
      ] },
      { title: 'International collaboration', paragraphs: [
        'He taught as a guest lecturer at the University of Hamburg and helped secure DAAD support for 12 students to attend summer school there. He also helped establish partnerships with the University of Potsdam and Right To Play Ghana.',
      ] },
    ],
  },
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
    sections: [
      { title: 'Profile', paragraphs: [
        "Kwabena Ampaben-Kyereme is an accomplished Chartered Accountant and seasoned finance professional with 11 years of post-qualification experience and extensive expertise in strategic financial management, public financial administration, institutional governance, procurement and contract management.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Master of Business Administration (MBA) in Accounting, University of Cape Coast",
        "Bachelor of Laws (LLB), Central University",
        "Bachelor of Commerce, University of Cape Coast",
        "Bachelor of Education, University of Cape Coast",
      ] },
      { title: 'Professional background', paragraphs: [
        "Prior to joining Foso College of Education as Finance Officer in November 2020, he served as a Finance Advisor at Ipas, an international nonprofit organisation headquartered in North Carolina, United States of America, where he was responsible for procurement, contract management and accounting and finance functions.",
        "He provides strategic financial leadership and expert professional advice to Management and the Governing Council. He oversees the College’s financial planning, budgeting, financial reporting, resource mobilisation, expenditure management, internal controls and statutory compliance.",
        "His distinctive multidisciplinary background in accounting, finance, law and education provides him with a comprehensive perspective on institutional leadership, corporate governance and regulatory compliance.",
        "He is committed to professional excellence, ethical leadership, fiscal discipline, transparency and accountability, with a firm conviction that sound financial governance is fundamental to institutional excellence, sustainable growth and the effective delivery of the College’s educational mandate.",
      ] },
      { title: 'Professional qualifications', paragraphs: [
        "Fellow of the Association of Chartered Certified Accountants (FCCA), United Kingdom",
        "Member of the Institute of Chartered Accountants, Ghana (ICAG)",
        "Certification in Public Financial Management, International Monetary Fund (IMF)",
      ] },
    ],
    image: '/media/staff/kwabena-kyereme.jpg',
  },
  'ebenezer-takyi-danquah': {
    name: "Mr. Ebenezer Takyi-Danquah",
    email: "e.takyi-danquah@fosco.edu.gh",
    phone: "0244083589",
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. Ebenezer Takyi-Danquah is a Chartered Accountant, finance professional, educator and researcher with over eight years of professional experience in accounting, internal auditing, financial management, risk management and corporate governance. His work focuses on strengthening institutional accountability, promoting regulatory compliance, safeguarding institutional resources and enhancing operational efficiency.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Master of Commerce (MCom) in Finance – University of Cape Coast.",
        "Bachelor of Commerce (BCom) in Accounting, First Class Honours – University of Cape Coast.",
        "Chartered Accountant (CA) – Institute of Chartered Accountants, Ghana (ICAG).",
        "Post-Chartered Diploma in Forensic Audit.",
        "Professional Teacher Training – Komenda College of Education.",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education, Mr. Takyi-Danquah served as an Internal Auditor in two rural banks in Ghana, where he acquired considerable experience in financial controls, risk assessment, regulatory compliance and institutional governance. He also serves as an Assistant Lecturer at the University of Cape Coast, Institute of Distance Learning, teaching courses in accounting, finance and auditing.",
        "As College Internal Auditor at FOSCO, he provides independent assurance and advisory services to Management, the Audit Committee and the Governing Council, contributing to effective governance, prudent resource utilisation and institutional development.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His professional and research interests include corporate governance, forensic auditing, risk management, financial management, environmental and sustainable finance, and the application of artificial intelligence in finance and auditing. He is passionate about professional excellence, ethical leadership, research and mentorship.",
      ] },
    ],
    image: '/media/staff/ebenezer-takyi-danquah.jpg',
  },
  'rebecca-esi-ampofo': {
    name: "Ms. Rebecca Esi Ampofo",
    email: "r.ampofo@fosco.edu.gh",
    phone: "024 330 7478",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "M.Ed Teacher Education",
        "Mphil Basic Education ( Social Studies)",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining FOSCO, Ms. Ampofo taught and mentored student teachers. She teaches Human–Land Issues in Ghana and Principles and Methods of Teaching Social Studies.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "Her professional interests include assessment literacy and mentoring pre-service and in-service teachers.",
      ] },
    ],
    image: "/media/2022/06/99A4869.jpg",
  },
  'michael-brewu-mensah': { name: 'Mr. Michael Brewu Mensah', image: '/media/staff/michael-brewu-mensah.jpg' },
  'eddie-essel-dadzie': { name: 'Mr. Eddie Essel-Dadzie', image: '/media/2022/05/99A4810.jpg' },
  'jonathan-lord-sam': {
    name: "Mr. Jonathan Lord-Sam",
    email: "j.lord-sam@fosco.edu.gh",
    phone: "0543923558",
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. Jonathan Lord-Sam is the Head of the College Stores. His responsibility is to operate, manager and control the college stores.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Mcom procurement and supply chain management (UCC)",
        "Msc procurement and supply chain management (UCC)",
        "B'tech procurement management (TTU)",
        "International Diploma Stores management and inventory control (CIC - UK)",
        "Diploma Supply chain management (ICM - UK)",
        "HND Marketing (CCTU)",
      ] },
      { title: 'Professional qualifications', paragraphs: [
        "Full Chartered Member of GIPS",
      ] },
    ],
    image: '/media/staff/jonathan-lord-sam.jpg',
  },
  'emmanuel-boateng': {
    name: "Mr. Emmanuel Boateng",
    email: "e.boateng@fosco.edu.gh",
    phone: "0243763387",
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. Emmanuel Boateng aspire to train teachers for them to be able to fit into the contemporary society.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Mphil in Applied Linguistics",
        "B.Ed Ghanaian Language",
      ] },
      { title: 'Professional background', paragraphs: [
        "Mr. Boateng taught at junior and senior high schools, where he mentored newly qualified teachers. At FOSCO, he teaches morphology, linguistics, oral literature, creative writing, methods of teaching Ghanaian languages, essay writing, comprehension, summary writing and translation practice.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His professional interests include classroom assessment, teacher mentorship and inclusive education.",
      ] },
    ],
    image: "/media/2022/07/99A4823-e1658938144711.jpg",
  },
  // TODO: photographs still to be supplied by the College.
  'dzifa-amedzome': { image: '/media/staff/dzifa-amedzome.jpg', name: 'Mrs. Dzifa Amedzome' },
  'prosper-avea': {
    name: "Mr. Prosper Avea Avea",
    email: "p.avea@fosco.edu.gh",
    phone: "0243309379",
    sections: [
      { title: 'Profile', paragraphs: [
        "Prosper Avea Avea is a Senior Administrative Assistant in the Quality Assurance Unit at Foso College of Education, bringing over nine years of combined experience in institutional quality assurance, academic administration, project management, and stakeholder engagement.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "MA in Development Studies – University of Ghana, Legon",
        "BA in Political Science and Linguistics – University of Ghana, Legon",
      ] },
      { title: 'Professional background', paragraphs: [
        "In his current role, he coordinates institutional self-assessment and quality audit exercises, administers the College’s Internal Quality Assurance (IQA) framework, and prepares regulatory returns for the Ghana Tertiary Education Commission (GTEC) and the affiliating university. He also analyses academic performance indicators and course evaluation data to support decision-making by Management and the Academic Board. Within the College, he serves on the Examination Committee.",
        "Prior to joining Foso College of Education, he served as Projects and Fundraising Manager at TEERE and managed a women’s economic empowerment initiative with Plan International Ghana, leading multi-district research, advocacy, grant management, and community livelihood programmes.",
      ] },
      { title: 'Selected publication', paragraphs: [
        "Selected Publication: Co-author of \"The Absence of a Disability Measurement System in the Disbursement of the District Assembly Common Fund for Persons with Disabilities in Ghana: How the Most Vulnerable Are Denied Access\" (Review of Disability Studies: An International Journal, 2019).",
      ] },
      { title: 'Professional links', paragraphs: [
        "LinkedIn: linkedin.com/in/prosper-avea-avea-94a436110",
      ] },
    ],
    image: '/media/staff/prosper-avea.jpg',
  },

  // Languages
  'richard-morrison': { name: 'Mr. Richard Morrison', image: '/media/2022/05/99A5140-Recovered.jpg' },
  'leticia-asamoah': {
    name: "Ms. Leticia Asamoah",
    email: "leticia.asamoah@fosco.edu.gh",
    phone: "0243164408",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "M.phil Applied Linguistics",
        "B ed in GH. Lange.",
      ] },
      { title: 'Professional background', paragraphs: [
        "She taught at Apam SHS before joining Fosco. She is currently the Head of GH. Language unit. She handles courses including, phonology of GH. Lang. Writing techniques, the use of GH. Lang. Asamoah a medium of instructions",
      ] },
    ],
    image: "/media/2022/05/99A4903-e1658669941230.jpg",
  },
  'fiifi-kennedy': { name: 'Mr. Fiifi Kennedy', image: '/media/2022/05/99A5282.jpg' },
  'ruby-jecty': { name: 'Ms. Ruby Jecty', image: '/media/2022/05/99A4832-e1659524443981.jpg' },
  'jerome-nketsiah': {
    name: "Dr. Jerome Nketsiah Jnr",
    email: "j.nketsiah@fosco.edu.gh",
    phone: "+233542016437",
    sections: [
      { title: 'Profile', paragraphs: [
        "Dr. Jerome Nketsiah is a Lecturer and the Head of the Languages Department at Foso College of Education.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "PhD in Curriculum and Teaching, University of Cape Coast (UCC)",
        "MPhil in Ghanaian Language Studies, University of Education, Winneba",
        "BA in Ghanaian Language and Religion and Human Values, University of Cape Coast (UCC)",
      ] },
      { title: 'Professional background', paragraphs: [
        "Dr. Nketsiah is an Editor of the Journal of Early Childhood Development and Education and a reviewer to several peer reviewed Journals. He has been trained in early grade reading data analysis at the University of Cape Town and in research writing and grant development through programmes run by the REAL centre at the University of Cambridge and Education Sub-Saharan Africa (ESSA). He facilitates at national and international forums on foundational learning and mentors student researchers.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His research centres on Ghanaian language pedagogy, foundational literacy, early childhood education and curriculum studies, with further interests in literacy in special education and educational leadership. He has published in reputable peer-reviewed journals on topics including language policy, linguistic insecurity, language shift, and the teaching of Ghanaian languages. He is a member of an international consortium to strengthen the capacity of early childhood education and care teachers.",
      ] },
    ],
    image: "/media/2022/07/99A5146-e1658937962845.jpg",
  },
  'faustina-nana-taylor': {
    name: "Ms. Faustina Nana Fosua Taylor",
    email: "f.taylor@fosco.edu.gh",
    phone: "0541240119",
    sections: [
      { title: 'Profile', paragraphs: [
        "Ms. Taylor, a lecturer from the Language Department, Fante unit focuses on helping train teachers who are not only professional in books and papers but also productive on their field of profession.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "PhD in Ghanaian Language Studies, specialising in Linguistics (in progress)",
        "MPhil in Ghanaian Language Studies",
        "Bachelor of Arts (Fante Education)",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education, Ms. Taylor taught at different levels of education: primary, J. H s. and S. H. S. Here, she teaches courses from the department, and also carry on every responsibility assigned to her by the S. T. S office, management, supervise project works among others.",
      ] },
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
    sections: [
      { title: 'Qualifications', paragraphs: [
        "M. Phil in Social Studies (University of Education, Winneba)",
        "B. Ed. in Social Studies (University of Education, Winneba)",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education, Mr. Ampem-Darko taught Social Studies at the Senior High School level. At FOSCO, his work focuses on facilitating lessons, guiding student-teachers during their internship.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His professional interests include classroom assessment, mentoring student-teachers and inclusive education. His research areas include assessment, gender mainstreaming and environmental awareness and sustainability.",
      ] },
    ],
    image: "/media/2022/06/99A5143-Recovered.jpg",
  },
  'john-paul-annan': { name: 'Mr. John Paul Annan', image: '/media/2022/06/99A5128-Recovered.jpg' },
  'robert-mensah': {
    name: "Mr. Robert Mensah",
    email: "r.mensah@fosco.edu.gh",
    phone: "0245998333",
    sections: [
      { title: 'Profile', paragraphs: [
        "Robert Mensah is an Assistant Lecturer in the Religious and Moral Education (RME) Unit of the Department of Social Sciences at Foso College of Education, Assin Foso, Ghana. He teaches African Traditional Religion (EBS 128), Religious Experience of Humankind (EBS 138), Curriculum Studies in RME (EBS 246), Environmental Ethics (EBS 294), African Traditional Religion and Health Management (EBS 375), Islamic Studies (EBS 340), and Methods of Teaching RME (EBS 324).",
      ] },
      { title: 'Qualifications', paragraphs: [
        "PhD candidate, Department of Religion and Human Development, KNUST, Kumasi, Ghana",
        "MPhil in Religious Studies, KNUST",
        "BA in Religious Studies, KNUST",
        "Teacher’s Certificate ‘A’, St. Joseph’s College of Education, Bechem, Ghana",
      ] },
      { title: 'Professional background', paragraphs: [
        "His work focuses on teaching and assessing student teachers, supporting them with lesson planning, helping them integrate contemporary pedagogies into RME, and supervising project work, teaching practice, and Supported Teaching in Schools (STS).",
        "From 2006 to 2011, Robert taught at Ibrahimyya Islamic Basic School in Pokukrom, Mankranso South-East, where he also served as Acting Headteacher. He taught at Gowrie Senior High Technical School in the Upper East Region from 2015 to 2020, and at Yaa Asantewaa Girls’ Senior High School in Tanoso, Kumasi, from September 2020 to May 2021. He joined Foso College of Education in 2021.",
        "Since July 2025, he has served as Acting Head of the Department of Creative Art. He is also a member of the Supported Teaching in Schools Committee, the Assessment and Examination Committee, and the Development Committee for the 2025/2026 academic year. Previously, he served as Acting Head of the RME unit during the 2024/2025 academic year and as Academic Counsellor in the unit during the 2021/2022 and 2022/2023 academic years.",
        "Robert was a member of the BRIDGE Project, a collaboration between Kwame Nkrumah University of Science and Technology (KNUST) and RWTH Aachen University, which concluded in 2026. Through the project, he attended a week-long capacity-building workshop at RWTH Aachen University in November 2024 and completed a three-month academic stay there from April to July 2025.",
      ] },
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
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. John Mensah is an Assistant Lecturer in the Department of Mathematics and ICT at Foso College of Education in Assin Foso and a specialist in mathematics education. He is a dedicated, results-oriented teacher educator with more than eighteen years of progressive experience across basic, secondary, and tertiary education in Ghana. He holds a Master of Philosophy (M.Phil.) in Mathematics Education, a Bachelor of Education (B.Ed.) in Mathematics from the University of Education, Winneba, and a Teacher’s Certificate A (3-Year Post-Secondary) from Komenda College of Education. He specializes in preparing pre-service teachers using modern, learner-centered pedagogical approaches aligned with the Ghana National Teachers’ Standard (NTS).",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education, Mr. Mensah served with the Ghana Education Service (GES) as a Junior High School (JHS) teacher, teaching Mathematics, and was involved in committee duties and school administration.",
        "At Foso College of Education, Mr. Mensah teaches and facilitates general and elective courses including Geometry, Statistics and Probability, Calculus, Methods of Teaching Mathematics, Algebra, Trigonometry, and Vectors and Mechanics. He is involved in assessing and evaluating pre-service teachers in internal examinations and in preparing them for external assessment.",
        "Beyond lecture room instruction, he actively supervises Supported Teaching in Schools (STS) practicums, mentors student teachers on action research projects, and serves as an academic advisor. He engages in Continuing Professional Development (CPD) and extension services by contributing to capacity building for in-service teachers, participating in departmental and college administration, serving on committees, and rendering community or national service as assigned by college leadership.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "Mr. Mensah research interests center on mathematics teaching and learning, pedagogical integration of ICT, and continuous professional development, with twelve (12) peer-reviewed publications. He has participated in and facilitated conferences and workshops.",
      ] },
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
    sections: [
      { title: 'Profile', paragraphs: [
        "Gabriel Ansah is the Head of Department for Mathematics and ICT and a Teacher Educator at Foso College of Education, Assin Fosu, where he has served since 2009 to date.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "PhD in Curriculum and Teaching in ICT, University of Cape Coast (in progress)",
        "MSc in Information Technology, Kwame Nkrumah University of Science and Technology",
        "B.Ed in Information Technology, University of Education, Winneba (Kumasi Campus)",
        "Certificate in Network Essentials, IPMC",
      ] },
      { title: 'Professional background', paragraphs: [
        "He is a constructivist teacher who believes that learners do not just receive knowledge, they actively build it through experience, reflection, discussion and practice.",
        "As a constructivist teacher educator, he puts the learner at the centre of lessons, builds on prior knowledge, uses real-life experiences, acts as a facilitator and promotes collaboration.",
        "He has served as Project Lead and Technical Lead for the TESSA (Teacher Education in Sub-Saharan Africa) Project at Foso College of Education, as ICT Coordinator and Head of ICT Unit, as Department Secretary and as Academic Counsellor.",
        "He has served on the following committees: ICT Representative on the Quality Assurance Unit, Member of the Time Table Committee and Secretary of the ICT Committee. He is also the President of the Colleges of Education Teachers Association of Ghana (CETAG - FOSCO Local).",
      ] },
    ],
    image: "/media/2022/07/99A4963-e1658674679638.jpg",
  },

  // Science
  'judith-asabil': {
    name: "Ms. Judith Asabil",
    email: "j.asabil@fosco.edu.gh",
    phone: "0244978141",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "Undergraduate qualification in Science Education, University of Cape Coast",
        "Postgraduate qualification in Science Education, University of Cape Coast",
      ] },
      { title: 'Professional background', paragraphs: [
        "Her professional experience spans science teaching at both basic and tertiary levels. She previously taught science in basic schools and currently serves as a lecturer in the department of science at Foso College of Education.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "Her academic and professional interest include science pedagogy, teacher education, curriculum development, educational research and teacher professional development. She is committed to promoting effective science teaching and preparing student-teachers for professional practice.",
      ] },
    ],
    image: "/media/2022/07/99A4892-e1658678685277.jpg",
  },
  'francis-quansah': {
    name: "Mr. Francis Quansah",
    email: "f.quansah@fosco.edu.com",
    phone: "0244934634",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "MPhil in Science Education",
        "MEd in Science Education",
        "BEd in Science",
      ] },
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
    sections: [
      { title: 'Qualifications', paragraphs: [
        "MPhil in Science Education, University of Education, Winneba",
        "MEd, University of Education, Winneba",
        "BEd, University of Education, Winneba",
      ] },
      { title: 'Professional background', paragraphs: [
        "Mr Isaac Asare teaches biology, Instructional Methods in Science and also supervised students' Practicum.",
        "Currently, he is the coordinator for Professional Development, Research and International Relations.",
      ] },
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
    sections: [
      { title: 'Profile', paragraphs: [
        "Ms. Sophia Komasi is passionate about equipping future educators with relevant practical skills and knowledge in Food and Nutrition.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "MPhil in Food and Nutrition, University of Cape Coast",
        "B.Ed. in Home Economics (Food and Nutrition), University of Cape Coast",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education, she worked as a Nutrition Coordinator for several years, gaining experience in nutrition-related interventions, community nutrition, and the promotion of healthy dietary practices.",
        "At FOSCO, she teaches Food and Nutrition-related courses, emphasising the application of nutrition and food science principles to real-life situations.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "Her professional interests include public health nutrition, maternal and child nutrition, food safety, and meal planning.",
      ] },
    ],
  },

  // Education Studies
  'yvonne-debrah': { name: 'Yvonne Debrah', image: '/media/staff/yvonne-debrah.jpg' },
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
    sections: [
      { title: 'Profile', paragraphs: [
        "Dr. Sylvester Tenkorang's work focuses on helping students and young people in the area of academic, personal-social and career adjustment and development.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "PhD Guidance and Counselling",
        "Mphil Guidance and Counselling",
        "Bsc Psychology",
      ] },
      { title: 'Professional background', paragraphs: [
        "Dr. Tenkorang has worked as a tutor at the College of Distance Education, UCC, an adjunct Lecturer at the Presbyterian University Ghana and the Ghana Baptist University College before moving to Foso College of Education. At FOSCO, he teaches courses in Education Studies and works as the College Counsellor. He has helped in preparing course materials for Introduction to Guidance and Counselling.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His professional interests include student and young adult concerns and adjustment in schools.",
      ] },
    ],
    image: "/media/2022/07/99A4867-e1658676352675.jpg",
  },

  // Additional staff supplied in the November 2026 website update form.
  'george-kwame-twum': {
    name: "Mr. George Kwame Twum",
    email: "georgekt92@gmail.com",
    phone: "0547078123",
    sections: [
      { title: 'Professional background', paragraphs: [
        "Mr. Twum previously taught at Enyen Maim Methodist Primary School.",
      ] },
    ],
  },
  'nathaniel-adams': { image: '/media/staff/nathaniel-adams.jpg',
    name: "Mr. Nathaniel Adams",
    email: "n.adams@fosco.edu.gh",
    phone: "0200660680",
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. Adams handles human resource matters for academic and non-academic staff at Foso College of Education.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "MBA in Human Resources Management (ongoing), University of Cape Coast",
        "Bachelor’s degree in Management, University of Cape Coast",
        "HND in Marketing, Takoradi Technical University",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining FOSCO, Mr. Adams worked as a Human Resources Assistant at Contracta Construzioni Italia and as a Business Development Manager in Vodafone Ghana’s Business Solutions team in Takoradi. He is a board member and director of Comfort Academy and CEO of DebNat Business Hub.",
      ] },
    ],
  },
  'juliet-yeboah-okyere': {
    name: "Ms. Juliet Yeboah Okyere",
    email: "j.okyere@fosco.edu.gh",
    phone: "0245280729",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "Master of Science in Project Management, Kwame Nkrumah University of Science and Technology",
        "Bachelor's degree in Rural and Community Development, Presbyterian University Ghana",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education, Juliet worked as Labour Intensive Public Works Assistant with Ghana Productive Safety Net Project under the Ministry of Local Government.",
      ] },
    ],
  },
  'richard-mensah': {
    name: "Mr. Richard Mensah",
    email: "richard.mensah@fosco.edu.gh",
    phone: "0552518265",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "BSc. Psychology",
      ] },
      { title: 'Professional background', paragraphs: [
        "As a Senior Administrative Assistant, Mr. Richard Mensah is in charge of Operations at Foso College of Education, with experience in administrative management, institutional operations, organizational coordination and committee administration. He plays an active role in supporting the College's administrative and operational functions, with a commitment to efficiency, accountability and institutional development. He is dedicated to continuous professional development and has a keen interest in public administration, governance and organizational development.",
      ] },
    ],
  },
  'joseph-patrick-mensah': {
    name: "Mr. Joseph Patrick Mensah",
    email: "p.mensah@fosco.edu.gh",
    phone: "0591045840",
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. Mensah oversees landscaping and helps maintain a calm, clean campus environment.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Msc. Soil Science [National University of Lesotho]",
        "PGDTLHE [University of Education Winneba]",
        "BSc. Agriculture Science [Kwame Nkrumah University of Science &Technology ]",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining FOSCO, Mr. Mensah worked as a Research and Laboratory Assistant at FAO in Lesotho. He audited farms, analysed the biological, physical and chemical properties of soil and prepared research reports. At FOSCO, he oversees landscape design and sanitation to support teaching and learning.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His interests include waste management and recycling, agricultural productivity and sustainability, agricultural education, environmental engineering and risk assessment.",
      ] },
    ],
  },
  'hannah-wiafe': { image: '/media/staff/hannah-wiafe.jpg',
    name: "Ms. Hannah Wiafe",
    email: "h.wiafe@fosco.edu",
    phone: "0241207920",
    sections: [
      { title: 'Profile', paragraphs: [
        "Ms. Hannah Wiafe's work focuses on helping the smooth running of College's daily administrative activities.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "MBA in Human Resource Management (UCC)",
        "BSc in Procurement and Supply Chain Management(UEW)",
        "Diploma in Business Studies in Secretarial (Archbishop Porter Girls' Polytechnic, Elmina)",
      ] },
      { title: 'Professional background', paragraphs: [
        "Ms. Hannah Wiafe joined the College in 2020 after succesful completion of her National Service at the College. At FOSCO her roles involves providing office support, handling correspondence and assisting management, lecturers, staff and students",
      ] },
    ],
  },
  'augustine-kwakye': { image: '/media/staff/augustine-kwakye.jpg?v=2',
    name: "Mr. Augustine Kwakye",
    email: "augustinekwakye633@yahoo.com",
    phone: "0243102305",
    sections: [
      { title: 'Profile', paragraphs: [
        "As Accountant, Mr. Kwakye supports the College’s day-to-day financial operations.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Bachelor of Commerce",
        "MBA in Business Administration",
        "MBA in Accounting",
      ] },
      { title: 'Professional background', paragraphs: [
        "During Mr. Kwakye’s tenure as Finance Officer, the College improved its road network and developed a car park and a hostel. The hostel was later converted into lecturers’ offices. He recalls strong academic performance among students during this period.",
      ] },
    ],
  },
  'kasim-smith': {
    name: "Mr. Kasim Smith",
    email: "k.smith@fosco.edu.gh",
    phone: "0546200002",
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. Kasim Smith is a Lecturer in the Vocational Skills Department at Foso College of Education, Ghana. His teaching and academic interests focus on Family Resource Management, Home Economics, Family Studies, Housing and Housing Management, and Technical and Vocational Education and Training (TVET). He is passionate about teacher education, student development, research, and equipping students with practical knowledge and competencies for personal, professional, and societal development.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Ph.D. in Family Ecology and Resource Management (Ongoing), University of Cape Coast.",
        "M.Phil. in Family Resource Management, University of Cape Coast.",
        "B.Ed. in Home Economics, University of Cape Coast.",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education in October 2026, Mr. Smith served as a Course Facilitator at the University of Cape Coast's College of Distance Education, facilitating undergraduate courses through face-to-face and online sessions. Additionally, he served as Subject Teacher at New Nsutam Senior High Technical School, where he taught Management in Living and Food and Nutrition.",
        "At Foso College of Education, he teaches courses including Sociology of the Family, Issues in Family Finance, Principles of Housing and Housing Management, Introduction to Family Resource Management, Housing and Home Improvement, Foundations of TVET, Entrepreneurship and Small Business Management, and Curriculum Studies in Home Economics, among others. His teaching focuses on developing students' understanding of family systems, resource management, financial decision-making, housing, entrepreneurship, and vocational education.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His research interests include Family Studies, Family Finance, Resource Management, Home Economics, Educational Leadership, Housing, College Students' Well-being, and Entrepreneurship. He has co-authored scholarly publications on the influence of the physical features of housing environments on students' residential satisfaction and the determinants of savings and investment practices among rural women in Ghana.",
      ] },
    ],
  },
  'prosper-yao-agbezuge': {
    name: "Mr. Prosper Yao Agbezuge",
    email: "p.agbezuge@fosco.edu.gh",
    phone: "0245457200",
    sections: [
      { title: 'Profile', paragraphs: [
        "Prosper Yao Agbezuge's work focuses on all the vehicles in the college, allocation of vehicle to the drivers, maintenance of the school vehicles, and advice management on transportation issues",
      ] },
      { title: 'Qualifications', paragraphs: [
        "M TECH in Automotive Engineering ( Ho Tech. University)",
        "B TECH in Automotive Engineering ( KNUST )",
        "Diploma in Education. ( Winneba )",
        "HND. ( Ho Tech. University)",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining Foso College of Education, Mr. Agbezuge taught both theory and practical skills in the Automotive Department at Kpando Technical Institute. He also has more than two decades of experience in the automotive industry.",
      ] },
    ],
  },
  'josephine-kwaw': {
    name: "Ms. Josephine Kwaw",
    email: "j.kwaw@fosco.edu.gh",
    phone: "0545822459",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "PhD in Literature in English: Ongoing- UCC",
        "M.Phil in Literature in English- UCC",
        "MA in English Language- UCC",
        "B.Ed English Language- Valley View",
      ] },
      { title: 'Professional background', paragraphs: [
        "Josephine Kwaw is an experienced educationist with 26 years of teaching experience in English Language at the pre-tertiary level and 8 years of teaching experience at the tertiary level. She is currently a Lecturer at Foso College of Education, where she teaches English Language and Literature in English. Her professional experience reflects a sustained commitment to language education, literary scholarship, and the development of learners’ critical and analytical competencies.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "Her research interests lie in gender and literary studies, with particular emphasis on feminist literary criticism, gender representation, and women’s experiences. As a feminist scholar, she interrogates the representation and positioning of women in society and literature while advocating women’s agency, emancipation, and empowerment. Her broader scholarly commitment is to contribute to conversations that challenge gender inequalities and advance the visibility, voices, and experiences of women.",
      ] },
    ],
  },
  'daniel-korankye-aboah': {
    name: "Mr. Daniel Korankye Aboah",
    email: "d.aboah@fosco.edu.gh",
    phone: "0241984491",
    sections: [
      { title: 'Profile', paragraphs: [
        "Mr. Aboah has taught at both secondary and tertiary levels.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Bachelor of Education in Social Science Education, specialising in Economics and Geography",
        "Master of Philosophy in Measurement and Evaluation",
      ] },
      { title: 'Professional background', paragraphs: [
        "Mr. Aboah began his teaching career at St. Augustine’s College, where he taught for four years. At Foso College of Education, he contributes to teaching, teacher preparation and professional development.",
        "He uses evidence from assessments to improve teaching and help student teachers reflect on their practice. He also supports continuing professional development, research and the College’s development.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "His interests include educational measurement and evaluation, assessment, curriculum development, teacher education, educational research and teaching methods.",
      ] },
    ],
    image: '/media/staff/daniel-korankye-aboah.jpg',
  },
  'elizabeth-asamoah': {
    name: "Ms. Elizabeth Asamoah",
    email: "e.asamoah@fosco.edu.gh",
    phone: "0543522250",
    sections: [
      { title: 'Profile', paragraphs: [
        "Elizabeth Asamoah’s work focuses on music education, practical music instruction, student teacher development and the exploration of indigenous African musical traditions.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Master of Philosophy in Music Education",
        "Bachelor of Arts in Music Education",
      ] },
      { title: 'Professional background', paragraphs: [
        "At Foso College of Education, Elizabeth Asamoah teaches Performing Arts, supports student teachers in developing practical and pedagogical music skills, and promotes culturally responsive approaches to music education.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "Her professional and research interests include music pedagogy, indigenous African music, music theory and the transmission of traditional musical knowledge.",
      ] },
    ],
    image: '/media/staff/elizabeth-asamoah.jpg',
  },
  'razak-adamu': {
    name: "Mr. Razak Adamu",
    email: "r.adamu@fosco.edu.gh",
    phone: "0541367673",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "Master of Philosophy (MPhil) in Physical Education",
        "Bachelor of Science (BSc) in Physical Education",
      ] },
      { title: 'Professional background', paragraphs: [
        "He has professional experience in teaching Physical Education at the senior high school level, having served as a Physical Education teacher at Edinaman Senior High School, Elmina. He is currently a Lecturer in the Science Department at Foso College of Education, Assin Fosu. His academic and professional interests include curriculum and pedagogy, teacher education, physical activity, and sports development. He is also actively engaged in academic research and scholarly publications in Physical Education and related fields.",
      ] },
    ],
  },
  'bimpine-augustine': {
    name: "Mr. Bimpine Augustine",
    email: "a.bimpine@fosco.edu.gh",
    phone: "0249038076",
    sections: [
      { title: 'Qualifications', paragraphs: [
        "BSC physical education",
        "MPhil Physical education",
      ] },
      { title: 'Professional background', paragraphs: [
        "Mr. Augustine taught physical education at Ahafoman SHTS in Goaso before joining the Science Department at FOSCO. His academic and professional interests include exercise science, nutrition and student mentoring.",
      ] },
    ],
  },
  'emmanuel-adjei': {
    name: "Mr. Emmanuel Adjei",
    email: "e.adjei@fosco.edu.gh",
    phone: "0543535312",
    sections: [
      { title: 'Profile', paragraphs: [
        "Involved in teaching course like Research Methods in Education, Educational Statistics, principle and Practice of Education, and. History and Development of Education in Ghana.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "MPHIL (Measurement and Evaluation) at University of Cape Coast",
        "Bachelor of Psychology and Foundations of Education (Mathematics Major) at University of Cape Coast",
        "Diploma in Basic Education at Accra College of Education",
      ] },
      { title: 'Professional background', paragraphs: [
        "Before joining FOSCO, Mr. Adjei taught mathematics at Mankessim Methodist ‘A’ Basic School (JHS) in the Mfantseman Municipality. He served as the school’s curriculum lead from 2022 to 2024 and as vice-chairman of the Mankessim local branch of GNAT.",
        "At Dunkwa Abonstsen Basic School in the Ekumfi District, he taught mathematics, science and ICT and served as curriculum lead. As a district trainer of trainers, he attended workshops and trained teachers on curriculum changes and mathematics education policies.",
      ] },
      { title: 'Additional responsibilities', paragraphs: [
        "Mr. Adjei supervises undergraduate students' project work, teaching practice and Supported Teaching in Schools (STS).",
        "He served as an Academic Counsellor for the 2025–2026 academic year.",
      ] },
    ],
    alsoServes: ['Essah Hall Master'],
    image: '/media/staff/emmanuel-adjei.jpg',
  },
  'susana-danso-mensah': { image: '/media/staff/susana-danso-mensah.jpg',
    name: "Ms. Susana Danso Mensah",
    email: "s.mensah@fosco.edu.gh",
    phone: "0249981266",
    sections: [
      { title: 'Profile', paragraphs: [
        "Ms. Susana Danso Mensah is a dedicated Mathematics educator whose work focuses on research and supporting student teachers in lesson planning, assessing pupil learning, and reflecting on classroom practice to enhance teaching effectiveness.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "M.Phil. in Mathematics Education, University of Cape Coast, 2021",
        "B.Ed. in Mathematics Education, University of Cape Coast, 2017",
      ] },
      { title: 'Professional background', paragraphs: [
        "Prior to joining Foso College of Education, Ms. Mensah taught at both the Junior High School and Senior High School levels. She taught at Amamoma Junior High School in Cape Coast, Winneba Senior High School, and Mfantsipim Senior High School, where she also mentored newly qualified teachers.",
        "Since joining Foso College of Education (FOSCO), she has taught courses in Mathematics Education and supervised student teachers during their school placements. She has published one journal article and has two additional articles currently at the acceptance stage for publication.",
        "Ms. Mensah has contributed significantly to teacher education through the development of a lesson observation guide that enables supervisors to provide constructive and targeted feedback to student teachers on their classroom instruction.",
      ] },
      { title: 'Research and professional interests', paragraphs: [
        "Inclusive Education",
        "Classroom Assessment",
        "Teacher Mentoring and Professional Development",
        "Student Teacher Supervision",
        "Reflective Teaching Practice",
      ] },
    ],
  },
  'deborah-obiri-asamoah': { image: '/media/staff/deborah-obiri-asamoah.jpg',
    name: "Ms. Deborah Obiri-Asamoah",
    email: "d.obiri-asamoah@fosco.edu.gh",
    phone: "0549005642",
    sections: [
      { title: 'Profile', paragraphs: [
        "Ms Deborah Obiri-Asamoah works together with cooks and pantry men as a supervisor to help to prepare quality meals for students and also prepares meals for the institutional programs that held on campus.",
      ] },
      { title: 'Qualifications', paragraphs: [
        "Btech in Hospitality Management",
        "HND in Hospitality Management",
      ] },
      { title: 'Professional background', paragraphs: [
        "Ms. Obiri-Asamoah began her national service at FOSCO, assisting the College matron with requisitions and meal preparation for staff and students. She then worked at the College as a casual employee for a year before joining the payroll in 2020.",
      ] },
    ],
  },
  'isaac-obeng': { name: 'Mr. Isaac Obeng' },
  'esther-boadi': { name: 'Ms. Esther Boadi', image: '/media/staff/esther-boadi.jpg' },
  'nana-agyeiwaa-asaku-yeboah': { name: 'Ms. Nana Agyeiwaa Asaku-Yeboah', image: '/media/staff/nana-agyeiwaa-asaku-yeboah.jpg' },
  'richared-obo-bonney': { name: 'Mr. Richared Obo-Bonney', image: '/media/staff/richared-obo-bonney.jpg' },
  'ernest-fobi': { name: 'Mr. Ernest Fobi', image: '/media/staff/ernest-fobi.jpg' },
  'gabriel-mensah': { name: 'Mr. Gabriel Mensah' },
  'sylvia-agbanyo': { name: 'Ms. Sylvia Agbanyo', image: '/media/staff/sylvia-agbanyo.jpg' },
  'gershon-amedzro-atsu': { name: 'Mr. Gershon Amedzro Atsu', image: '/media/staff/gershon-amedzro-atsu.jpg' },
  'samuel-coffie': { name: 'Mr. Samuel Coffie' },
  'frederick-idan': { name: 'Mr. Frederick Idan' },
  'john-hagan': { name: 'Mr. John Hagan' },
  'francis-owusu-ansah': { name: 'Mr. Francis Owusu Ansah' },
  'john-nyarkoh': { name: 'Mr. John Nyarkoh' },
  'francis-ghartey': { name: 'Mr. Francis Ghartey' },
  'portia-ocran': { name: 'Ms. Portia Ocran', image: '/media/staff/portia-ocran.jpg' },
  'obed-amofa-antwi': { name: 'Mr. Obed Amofa Antwi', image: '/media/staff/obed-amofa-antwi.jpg' },
  'james-freeman-acquah': { name: 'Mr. James Freeman Acquah' },
  'dzifa-abla-duwor': { name: 'Dzifa Abla Duwor' },
  'samuel-assuman': { name: 'Mr. Samuel Assuman' },
  'emmanuel-dadzie': { name: 'Mr. Emmanuel Dadzie' },
  'francis-thompson': { name: 'Mr. Francis Thompson' },
  'kweku-nkansah-yeboah': { name: 'Mr. Kweku Nkansah Yeboah' },
  'paul-amuriyaga': { name: 'Mr. Paul Amuriyaga', image: '/media/staff/paul-amuriyaga.jpg' },
  'wiliam-duodu': { name: 'Mr. Wiliam Duodu' },
  'alex-obrasi': { name: 'Mr. Alex Obrasi' },
  'richard-oduro': { name: 'Mr. Richard Oduro' },
  'edna-amoah': { name: 'Ms. Edna Amoah', image: '/media/staff/edna-amoah.jpg' },
  'felicia-fynn-cudjoe': { name: 'Ms. Felicia Fynn-Cudjoe' },
  'christiana-addae': { name: 'Ms. Christiana Addae' },
  'millicent-cobbinah': { name: 'Ms. Millicent Cobbinah' },
  'john-baidoo': { name: 'Mr. John Baidoo' },
  'andrews-thompson': { name: 'Mr. Andrews Thompson' },
  'enoch-ahengua': { name: 'Mr. Enoch Ahengua' },
  'stephen-aniah': { name: 'Mr. Stephen Aniah' },
  'simon-ndego': { name: 'Mr. Simon Ndego' },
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
  seat('staff', 'Representative, Non-Academic Staff'),
  seat('alumni', 'Representative, Alumni Association'),
  seat('students', 'Representative, Students’ Representative Council'),
];

export const OFFICERS = [
  at('isaac-obeng', 'College Secretary and Head of Unit'),
  at('assafuah-drokow', 'Head of Quality Assurance'),
  at('dzifa-amedzome', 'College Librarian'),
  at('prosper-yao-agbezuge', 'Principal Assistant Transport Officer'),
  at('kwabena-kyereme', 'Acting Finance Officer'),
  at('ebenezer-takyi-danquah', 'Internal Auditor'),
  at('michael-brewu-mensah', 'Procurement Officer'),
  at('eddie-essel-dadzie', 'IT Officer'),
  at('jonathan-lord-sam', 'Stores Officer'),
  at('emmanuel-boateng', 'Assessment Officer'),
  at('judith-asabil', 'Head of STS'),
  at('nathaniel-adams', 'Human Resource Officer'),
  at('juliet-yeboah-okyere', 'Estate Officer and Head of Unit'),
  at('paul-amuriyaga', 'Head of Security'),
  at('joseph-patrick-mensah', 'Grounds and Sanitation Officer'),
  at('edna-amoah', 'Matron'),
];

/** Student support posts held by staff, shown on the Guidance & counselling page. */
export const COUNSELLOR = at('sylvester-tenkorang', 'College Counsellor');

/** Academic staff by department, Head of Department first. Education Studies leads the page. */
export const ACADEMIC_STAFF = [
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
      at('yvonne-debrah', 'Lecturer, Education Studies'),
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
      at('kasim-smith', 'Lecturer, Vocational Skills'),
    ],
  },
];

/**
 * Non-academic staff by unit, Head of Unit first, laid out like the academic
 * staff. A unit with no members yet still appears, marked as awaiting
 * profiles — add people to PEOPLE above, then list them here with at(id, role).
 */
export const NON_ACADEMIC_STAFF = [
  { department: 'Registry', members: [
    at('isaac-obeng', 'College Secretary and Head of Unit'),
    at('esther-boadi', 'Registry Officer'),
    at('hannah-wiafe', 'Administrative Assistant'),
    at('richard-mensah', 'Senior Administrative Assistant, Operations'),
    at('nana-agyeiwaa-asaku-yeboah', 'Registry Officer'),
  ] },
  { department: 'Human Resources', members: [
    at('nathaniel-adams', 'Human Resource Officer'),
  ] },
  { department: 'Finance and Accounts', members: [
    at('kwabena-kyereme', 'Acting Finance Officer and Head of Unit'),
    at('augustine-kwakye', 'Accountant'),
    at('richared-obo-bonney', 'Account Officer'),
    at('ernest-fobi', 'Account Officer'),
    at('gabriel-mensah', 'Account Officer'),
    at('sylvia-agbanyo', 'Account Officer'),
  ] },
  { department: 'Audit', members: [
    at('ebenezer-takyi-danquah', 'Internal Auditor'),
    at('gershon-amedzro-atsu', 'Audit Officer'),
  ] },
  { department: 'Procurement', members: [
    at('michael-brewu-mensah', 'Procurement Officer'),
  ] },
  { department: 'Stores', members: [
    at('jonathan-lord-sam', 'Stores Officer'),
    at('samuel-coffie', 'Stores Officer'),
  ] },
  { department: 'Quality Assurance', members: [
    at('assafuah-drokow', 'Head of Quality Assurance'),
    at('prosper-avea', 'Senior Administrative Assistant'),
  ] },
  { department: 'Estate', members: [
    at('juliet-yeboah-okyere', 'Estate Officer and Head of Unit'),
    at('george-kwame-twum', 'Estate Officer'),
    at('francis-owusu-ansah', 'Electrician'),
    at('john-hagan', 'Carpenter'),
    at('john-nyarkoh', 'Carpenter'),
    at('francis-ghartey', 'Carpenter'),
  ] },
  { department: 'Library', members: [
    at('dzifa-amedzome', 'College Librarian'),
    at('samuel-assuman', 'Library Staff'),
    at('portia-ocran', 'Library Staff'),
    at('obed-amofa-antwi', 'Library Staff'),
  ] },
  { department: 'Information Technology', members: [
    at('eddie-essel-dadzie', 'IT Officer'),
  ] },
  { department: 'Assessment', members: [
    at('emmanuel-boateng', 'Assessment Officer'),
  ] },
  { department: 'Supported Teaching in Schools (STS)', members: [
    at('judith-asabil', 'Head of STS'),
  ] },
  { department: 'Transport', members: [
    at('prosper-yao-agbezuge', 'Principal Assistant Transport Officer'),
    at('emmanuel-dadzie', 'Driver'),
    at('francis-thompson', 'Driver'),
    at('kweku-nkansah-yeboah', 'Driver'),
  ] },
  { department: 'Security', members: [
    at('paul-amuriyaga', 'Head of Security'),
    at('wiliam-duodu', 'Security Officer'),
    at('alex-obrasi', 'Security Officer'),
    at('richard-oduro', 'Security Officer'),
  ] },
  { department: 'Kitchen and Catering', members: [
    at('edna-amoah', 'Matron'),
    at('deborah-obiri-asamoah', 'Senior Domestic Bursar'),
    at('felicia-fynn-cudjoe', 'Kitchen Staff'),
    at('christiana-addae', 'Kitchen Staff'),
    at('millicent-cobbinah', 'Kitchen Staff'),
    at('john-baidoo', 'Kitchen Staff'),
    at('andrews-thompson', 'Kitchen Staff'),
  ] },
  { department: 'Grounds and Sanitation', members: [
    at('joseph-patrick-mensah', 'Grounds and Sanitation Officer'),
    at('enoch-ahengua', 'Sanitation Staff'),
    at('stephen-aniah', 'Sanitation Staff'),
    at('simon-ndego', 'Sanitation Staff'),
  ] },
];

/**
 * Staff the College remembers: those who have passed on, and those who have
 * retired. Each list shows on its staff page only once it has someone in it.
 */
export const ACADEMIC_MEMORIAL = {
  inMemoriam: [at('richard-morrison', 'Former Head of Department, Languages')],
  retired: [
    at('solomon-essel-sam', 'Retired Lecturer, Science'),
    at('edger-stephen-boadi', 'Retired Lecturer, Vocational Skills'),
    at('charles-yankson', 'Retired Lecturer, Mathematics'),
    at('bismark-johns-ntsiful', 'Former Head of Department, Creative Arts'),
    at('juliana-ekuban', 'Lecturer, Social Sciences'),
  ],
};

export const NON_ACADEMIC_MEMORIAL = {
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
  { label: 'Guidance & Counselling', href: '/counselling', entries: [COUNSELLOR] },
  ...ACADEMIC_STAFF.map((group) => ({ label: group.department, href: group.href, entries: group.members })),
  ...NON_ACADEMIC_STAFF.map((group) => ({ label: group.department, href: '/non-academic-staff', entries: group.members })),
  { label: 'In Memoriam', href: '/academic-staff#in-memoriam', entries: ACADEMIC_MEMORIAL.inMemoriam },
  { label: 'Retired Staff', href: '/academic-staff#retired', entries: ACADEMIC_MEMORIAL.retired },
  { label: 'In Memoriam', href: '/non-academic-staff#in-memoriam', entries: NON_ACADEMIC_MEMORIAL.inMemoriam },
  { label: 'Retired Staff', href: '/non-academic-staff#retired', entries: NON_ACADEMIC_MEMORIAL.retired },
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

export const countAcademic = () => new Set(ACADEMIC_STAFF.flatMap((g) => g.members.map((m) => m.id))).size;
