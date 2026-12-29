// All text, links and questions live here.
// This file is public on GitHub: never put the secret code or ticket link in it.
const CONFIG = {
  welcomeTitle: "WELCOME TO CHRISTMAS 2026",

  songs: [
    "https://youtu.be/8S8bHhXjqVw",
    "https://youtu.be/VtyTLni5gu0"
  ],

  // "correct" must match one of the options exactly. Options are shuffled.
  quiz: [
    {
      question: "What is the best-selling single ever?",
      options: ["White Christmas", "Last Christmas", "Candle in the Wind 1997", "All I Want for Christmas Is You"],
      correct: "White Christmas"
    },
    {
      question: "According to this arcade, what is the top vape flavour at Christmas?",
      options: ["Candy cane", "Gingerbread", "Mulled wine", "Cinnamon apple"],
      correct: "Candy cane"
    },
    {
      question: "What colour are wild budgies?",
      options: ["Green and yellow", "Blue and white", "Red and blue", "Grey"],
      correct: "Green and yellow"
    }
  ],

  // The hookah game comes after this many quiz questions.
  hookahAfterQuestion: 2,
  hookahOrder: "One hookah, please!",
  hookahThanks: "Best hookah in town!",
  // Parts in the right order, from the bottom up, with a clue for each.
  hookahParts: [
    { id: "base", clue: "Start with the glass at the bottom" },
    { id: "water", clue: "Now fill the glass" },
    { id: "stem", clue: "Next, the tall metal part" },
    { id: "hose", clue: "Something to puff through" },
    { id: "bowl", clue: "A clay cup goes on top" },
    { id: "tobacco", clue: "Fill the cup with flavour" },
    { id: "foil", clue: "Cover it with something shiny" },
    { id: "coals", clue: "Bring the heat!" }
  ],

  raceRival: "RUDY",

  likedQuestion: "DID YOU LIKE YOUR GIFT SO FAR?",
  feedbackPrompt: "What should be better next Christmas?",
  // Paste your Formspree address here, like "https://formspree.io/f/abcdwxyz".
  // While it is empty, the player sends feedback to you from their own phone's share menu.
  feedbackUrl: "",

  codeClue: "My birthday, DDMMYYYY",
  // Made with lock.html. Safe to be public: it can't be read without the code.
  lockedGift: "f9je2IVRksLlsOpumNG8Ww==./zSkkvUJCDuItr7d.UyBdYvtHSH3OYqSOjb+jRiI7yusY7yD6WVh5k9WFkgCb1zSVG9lJLhK22Hi6amIQEYQIj65Ne3w0846hdEujTXMdea74Oh6yft1f9iPtHIJw1RTLLdRGvOjQ3eesFEAw5YV2pTpOh2RwsbO4f67p1plOGe0D7OwHYtsNDrsGu+5mqY2VE3FFSadZCLhnyVP0rHeZfT8fw+I="
};
