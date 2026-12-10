// All kk interface dictionaries (one file per area of the app), merged. See src/i18n/ui.ts.
import tabs from "./tabs";
import learn from "./learn";
import start from "./start";
import money from "./money";
import social from "./social";
import mentor from "./mentor";
import components from "./components";
import data from "./data";
import lib from "./lib";
import demo from "./demo";
import notify from "./notify";
import celebrate from "./celebrate";
import access from "./access";

const dict: Record<string, string> = {
  ...tabs,
  ...learn,
  ...start,
  ...money,
  ...social,
  ...mentor,
  ...components,
  ...data,
  ...lib,
  ...demo,
  ...notify,
  ...celebrate,
  ...access,
};

export default dict;
