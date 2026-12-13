// Invented classroom material. Keep incomplete lecture content on the server.
export const readings = {
  circles: [
    [
      'Introduction',
      'When a lecture is available online, students can pause, repeat or return to a difficult explanation. These options appear to make learning more accessible. Yet access to a recording does not necessarily mean access to the conditions needed to learn from it.',
    ],
    [
      'The study',
      'A teaching team followed 180 first-year students for one semester. All students attended the same course and could stream recordings of each lecture. In a voluntary survey, 108 students described how and where they used the recordings.',
    ],
    [
      'Findings',
      'Among the respondents, 74 reported using recordings to revisit a specific idea. Students who did this scored an average of six marks higher on the final assessment than students who watched entire lectures again.',
    ],
    [
      'Student experiences',
      'Several students who studied in a second language valued the chance to replay unfamiliar expressions. Others shared a device with family members or relied on limited mobile data. One student said, “I could watch at any time, but the only quiet time was after midnight.”',
    ],
    [
      'Interpretation',
      'The difference in marks may reflect existing study habits. Students who already take detailed notes might find it easier to locate a difficult passage. The survey did not measure note-taking skills or previous grades.',
    ],
    [
      'Implications',
      'Universities could add searchable transcripts and make recordings available for offline use. Whether these changes would reduce differences in achievement remains an open question. A comparison across courses could help identify who benefits and under what conditions.',
    ],
  ],
  slides: [
    [
      '01   /   The urban heat island',
      'Why can a city feel warmer than the surrounding countryside after sunset? Roads and roofs absorb energy during the day. These surfaces release heat slowly into the evening.',
    ],
    [
      '02   /   A street experiment',
      'At 3 pm, a shaded pavement measured 32 °C. An exposed pavement nearby measured 46 °C. Both readings came from the surface. Would the air temperature differ by the same amount?',
    ],
    [
      '03   /   Planning for shade',
      'Trees need time, space and water. A city can also install shelters at bus stops. Where would you provide shade first, and what information would you collect before deciding?',
    ],
  ],
  atlas: [
    [
      'Proposal',
      'Our university should keep its main library open all night during exams. Longer opening hours would give more students a fair chance to prepare.',
    ],
    [
      'Demand',
      'In May, the library recorded 850 visits in the last hour before closing. In a survey at the exit, 68% of 90 respondents said they wanted more time to study.',
    ],
    [
      'Access',
      'Students who work evening shifts often arrive late. A quiet space after midnight could be particularly useful for those who share a bedroom.',
    ],
    [
      'Costs',
      'The university would need to pay for extra staff and safe travel home. Some students argue that this money would help more people if it paid for longer weekend hours.',
    ],
    [
      'Recommendation',
      'The university should open the entire building overnight next term. The demand we observed just before closing suggests that all floors would be busy until morning.',
    ],
  ],
  data: [
    ...['2019', '2020', '2021', '2022', '2023', '2024'].map((y, i) => [
      y,
      [12, 9, 14, 17, 29, 24][i] + '% of respondents cycled to campus in ' + y + '.',
    ]),
    [
      'Survey method',
      'Each spring, 200 students answered a travel survey. In 2023 the survey took place near the bike racks. In other years the team used the main entrance.',
    ],
  ],
  missing: [
    [
      '01   /   Main idea',
      'Learning continues after a study session ends. During sleep, some new memories become more stable. This process is called consolidation.',
    ],
    [
      '02   /   Study design',
      'Two groups studied the same 30 word pairs. One group slept before a second test. The other group stayed awake. Both waited 12 hours.',
    ],
    [
      '03   /   Main result',
      'The group that slept remembered 21 pairs on average. The group that stayed awake remembered 16. The researchers did not report the spread of scores.',
    ],
    [
      '04   /   An alternative explanation',
      'One group took the second test in the morning and the other in the evening. Time of day may have influenced their results.',
    ],
    [
      '05   /   A better test',
      'A follow-up study could compare an afternoon nap with quiet rest. The researchers could then test everyone at the same time.',
    ],
  ],
  review: [
    [
      'Abstract',
      'We tested whether listening to instrumental music helps students concentrate. We conclude that music improves concentration for all university students.',
    ],
    [
      'Participants',
      'We invited 24 volunteers from the university orchestra to take part. All volunteers reported that they regularly listened to music while studying.',
    ],
    [
      'Procedure',
      'Participants completed a ten-minute proofreading test in silence. They repeated the same test while listening to familiar music. Everyone completed the tasks in this order.',
    ],
    [
      'Results',
      'Students identified an average of 12 errors in silence and 16 with music. The paper reports group averages only. Two students left before the second test and their first scores were retained.',
    ],
    [
      'Discussion',
      'We attribute the entire improvement to music. We recommend that universities play instrumental music in all shared study spaces.',
    ],
  ],
}
