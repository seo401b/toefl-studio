// Standard USD per million tokens. Cached input is counted as ordinary input.
export const rates = {
  "gpt-6.3-astra": [8, 40],
  "gpt-6.2-sol": [2, 10],
  "gpt-6.1-terra": [1, 5],
  "gpt-5.4": [2.5, 15],
  "gpt-5.4-mini": [0.75, 4.5],
};
const deep = "gpt-6.3-astra",
  coach = "gpt-6.2-sol",
  quick = "gpt-6.1-terra";
export const routes = {
  insight:[quick,1500],listeningTask:[coach,4200],writingTask:[coach,2600],buildTask:[quick,2200],auditTask:[quick,1600],transferTask:[quick,900],listenCoach:[coach,1000],
  readingTask: [coach, 4000],
  speakingSet: [quick, 2000],
  sentence: [quick, 2000],
  variation: [quick, 1000],
  talk: [quick, 1200],
  generate: [quick, 2300],
  writing: [coach, 5500],
  logic: [coach, 4600],
  task: [coach, 4800],
  recallCoach:[coach,2400],speech: [coach, 2800],
  remedy: [coach, 2500],
  check: [coach, 2600],
  diagnose: [deep, 3400],
};
export const backupModel = (model) =>
  model === quick ? "gpt-5.4-mini" : "gpt-5.4";
export const cost = (model, input, output) =>
  Math.ceil(input * rates[model][0] + output * rates[model][1]);
export function reserve(action, bytes) {
  const [model, max] = routes[action];
  return Math.max(
    ...[model, backupModel(model)].map((m) => cost(m, bytes + 1024, max)),
  );
}
