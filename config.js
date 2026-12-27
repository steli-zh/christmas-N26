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

  likedQuestion: "DID YOU LIKE YOUR GIFT SO FAR?",
  feedbackPrompt: "What should be better next Christmas?",
  // Paste your Formspree address here, like "https://formspree.io/f/abcdwxyz".
  // While it is empty, the player sends feedback to you from their own phone's share menu.
  feedbackUrl: "",

  codeClue: "My birthday, DDMMYYYY",
  // Made with lock.html. Safe to be public: it can't be read without the code.
  lockedGift: ""
};
