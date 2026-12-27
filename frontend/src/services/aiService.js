
import api from "./api";

import {
  getAccessToken
} from "../utils/storage";

export const sendAssistantMessage = async ({
  question,
  chatId,

  history = [],
  matchId,
  playerName,
  language = "en",
}) => {
  const token = getAccessToken();

  const response = await api.post("/ai/chat", {

    chatId,
    question,
    history,
    matchId,
    playerName,
    language,

  }, token ? {

    headers: {

      Authorization: "Bearer " + token

    }

  } : {});

  const result = response.data;

  if (!result?.success || !result.data) {
    throw new Error(
      result?.message || "The assistant did not answer."
    );
  }

  

  const data = result.data;

  const match =

    /^Cricsheet dataset *\| *(Indian Premier League [0-9/]+) *\| *([^\n|]+)\n+(.+)$/i

      .exec(

        (data.answer || "")

          .trim()

          .replace(/\r/g, "")

      );

  if(!match){

    return data;

  }

  const season = match[1].replace(

    "Indian Premier League",

    "IPL"

  );

  function fullName(name){

    return name

      .trim()

      .replace(/^V Kohli$/, "Virat Kohli")

      .replace(/^RG Sharma$/, "Rohit Sharma")

      .replace(/^JJ Bumrah$/, "Jasprit Bumrah")

      .replace(/^MS Dhoni$/, "MS Dhoni")

      .replace(/^MA Starc$/, "Mitchell Starc")

      .replace(/^DA Warner$/, "David Warner")

      .replace(/^JE Root$/, "Joe Root");

  }

  const stat =

    /^(Runs|Fours|Sixes|Wickets|Catches):\s*(\d+)$/i

      .exec(match[3]);

  if(stat){

    const unit = stat[1].toLowerCase();

    const verb =

      unit === "runs"

        ? "scored"

        : /fours|sixes/.test(unit)

        ? "hit"

        : "took";

    const noun =

      stat[2] === "1"

        ? unit === "catches"

          ? "catch"

          : unit === "sixes"

          ? "six"

          : unit.slice(0,-1)

        : unit;

    return {

      ...data,

      answer:

        fullName(match[2]) +

        " " + verb +

        " " + stat[2] +

        " " + noun +

        " in " + season + "."

    };

  }

  const leader =

    /^(.+?) - (\d+)$/

      .exec(match[3]);

  if(

    leader &&

    /^(runs|wickets)$/i.test(match[2].trim())

  ){

    const metric = match[2].trim().toLowerCase();

    return {

      ...data,

      answer:

        fullName(leader[1]) +

        (

          metric === "runs"

            ? " was the leading run scorer in "

            : " was the leading wicket taker in "

        ) +

        season +

        " with " +

        leader[2] +

        " " +

        metric +

        "."

    };

  }

  return data;


};


// ============================================================
// FILE 6K - SAFE AI WEBSITE NAVIGATION
// ============================================================

export function destination6K(data){

    if(

        data?.source!=="navigation"||

        data.action?.type!=="NAVIGATE"

    ){

        return null;

    }

    const destination=data.action.path;

    if(typeof destination!=="string"){

        return null;

    }

    const allowed=

        /^\/(?:live|matches|players|teams|series|analytics(?:\/predictions)?|ai|profile(?:\/(?:settings|favorites|notifications))?|matches\/[A-Za-z0-9_-]+(?:\/(?:scorecard|commentary))?)?$/;

    return allowed.test(destination)

        ? destination

        : null;

}

