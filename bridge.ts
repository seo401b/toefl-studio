import speaking from "./source/toefl_speaking_frames.html?raw";
import audio from "./source/audio.js?raw";
import writing from "./source/index.html?raw";
import script from "./source/app.js?raw";
import css from "./source/style.css?raw";
import base from "./book.json";
import { lessons } from "./lessons";
export const talk = speaking.replace(
  "</body>",
  () => "<script>" + audio + "</script></body>",
);
export const compose = writing
  .replace(
    '<link rel="stylesheet" href="/style.css">',
    () =>
      "<style>" +
      css +
      " .sidebar,.layout header{display:none!important}.layout{display:block!important}main{margin:0!important;padding:12px!important;width:auto!important} body{background:white}</style>",
  )
  .replace(
    /<script src=.*?<\/script><script.*?<\/script>/,
    () =>
      "<script>window.CONTENT=" +
      JSON.stringify({ ...base, questions: lessons }) +
      "</script><script>" +
      script +
      "</script>",
  );
