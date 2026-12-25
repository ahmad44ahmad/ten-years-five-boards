/* The identity colours, as the scripts write them into SVG attributes and inline styles.
   tools/build.mjs stops the build when one of them drifts from its --token in src/styles/tokens.css. */
export const C = {
  navy: '#0F3144', navy2: '#143B50', navy3: '#1A4459',
  b80: '#3F5361', b60: '#6F7E8A', b40: '#9FAAB2', b20: '#CFD6DB',
  teal: '#269798', t40: '#91C1C2', t20: '#C4E0E0',
  or: '#F7941D', y40: '#FDD589', line: '#ECEFF2',
  white: '#FFF',
  /* teal at half strength: one event in a heat cell */
  teal50: 'rgba(38,151,152,.5)',
};
