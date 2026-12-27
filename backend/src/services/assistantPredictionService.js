
"use strict";

// ============================================================
// CRICKET AI CONVERSATIONAL PREDICTION SERVICE
// ============================================================

const mlService=require("./mlService");

const {
    extractTeams
}=require("./assistantIntentService");

function response(

    answer,

    source="clarification"

){

    return {

        answer,

        source,

        language:"English"

    };

}

function clean(text){

    return String(text||"")

        .toLowerCase()

        .replace(/[?!.,]+$/,"")

        .replace(/\s+/g," ")

        .trim();

}

function predictionRequest(text){

    return (

        /\b(?:predict|estimate|project|forecast|what (?:will|could|would))\b/.test(text)

        &&

        /\b(?:final|innings|projected|total|score|finish)\b/.test(text)

        &&

        /\b(?:overs?|t20|odi)\b/.test(text)

    );

}

const recentPattern =

    /\brecent(?:ly)?\s*[:=]?\s*(\d+)\s*(?:runs?\s*(?:and|,)?\s*|\/\s*)(\d+)\s*(?:wickets?)?$/;

// ============================================================
// INTELLIGENT INNINGS PREDICTION
// ============================================================

async function answerPrediction(

    question,

    history=[],

    ml=mlService

){

    let text=clean(question);

    const previous=history

        .filter(item=>

            item?.role==="user"&&

            typeof item.content==="string"

        )

        .map(item=>clean(item.content));

    // ========================================================
    // RECENT PERFORMANCE FOLLOW-UP
    // ========================================================

    if(

        /^recent/.test(text)&&

        recentPattern.test(text)&&

        predictionRequest(previous.at(-1)||"")

    ){

        text=previous.at(-1)+" "+text;

    }

    // ========================================================
    // PROTECT OTHER AI QUESTIONS
    // ========================================================

    if(

        !predictionRequest(text)||

        /\b(?:who|career|batter|player|individual|winner)\b/

            .test(text)

    ){

        return null;

    }

    const example=

        "Please include the batting team, opposition, score, overs and format. "+

        "For example, predict the final score for India 90 for 2 "+

        "after 10 overs against Sri Lanka in a T20, "+

        "recent 18 runs and 1 wicket.";

    // ========================================================
    // EXTRACT MATCH INFORMATION
    // ========================================================

    const score=text.match(

        /\b(\d+)\s*(?:\/|for)\s*(\d+)\b/

    );

    const overs=text.match(

        /\b(?:after|in|at)\s+(\d+)(?:\.(\d+))?\s*overs?\b/

    );

    const teams=extractTeams(text);

    // ========================================================
    // FIRST INNINGS T20 SUPPORT
    // ========================================================

    if(

        !/\bt20\b/.test(text)||

        /\b(?:odi|second|2nd|chasing|chase|target|test)\b/

            .test(text)

    ){

        return response(

            "This conversational prediction currently supports "+

            "first-innings T20 scenarios."

        );

    }

    if(

        !score||

        !overs||

        teams.length!==2

    ){

        return response(example);

    }

    const runs=Number(score[1]);

    const wickets=Number(score[2]);

    const completedOvers=Number(overs[1]);

    const extraBalls=Number(overs[2]||0);

    const balls=completedOvers*6+extraBalls;

    // ========================================================
    // VALIDATE CRICKET INPUTS
    // ========================================================

    if(

        !Number.isSafeInteger(runs)||

        !Number.isSafeInteger(wickets)||

        !Number.isSafeInteger(balls)||

        extraBalls>5||

        (overs[2]&&overs[2].length>1)||

        balls<1||

        balls>=120||

        wickets>=10

    ){

        return response(

            "Please provide a valid unfinished T20 innings. "+

            "Use 0 to 9 wickets and a ball digit from 0 to 5."

        );

    }

    const recent=text.match(recentPattern);

    if(!recent){

        return response(

            "I have the score and overs. "+

            "Please provide the recent runs and wickets. "+

            "For example, say recent 18 runs and 1 wicket, "+

            "using your actual figures."

        );

    }

    const recentRuns=Number(recent[1]);

    const recentWickets=Number(recent[2]);

    if(

        recentRuns>runs||

        recentWickets>wickets

    ){

        return response(

            "Recent runs and wickets cannot exceed "+

            "the current innings totals."

        );

    }

    // ========================================================
    // PREPARE ALL 11 ML FEATURES
    // ========================================================

    const payload={

        match_type:"T20",

        team:teams[0],

        opposition:teams[1],

        innings_number:1,

        over_number:completedOvers,

        balls_bowled:balls,

        runs_so_far:runs,

        wickets_lost:wickets,

        current_run_rate:runs*6/balls,

        recent_runs:recentRuns,

        recent_wickets:recentWickets

    };

    // ========================================================
    // CALL REAL PYTHON MACHINE LEARNING MODEL
    // ========================================================

    try{

        const result=

            await ml.predictInningsScore(payload);

        if(

            !result.success||

            result.model!=="innings_score"||

            !Number.isFinite(result.prediction)||

            result.prediction<runs||

            result.missing_features_filled?.length!==0||

            result.adjusted

        ){

            throw new Error(

                "Prediction verification failed"

            );

        }

        const predicted=

            Math.round(result.prediction);

        const remainingRuns=predicted-runs;

        const runRate=

            Number(payload.current_run_rate.toFixed(2));

        const remainingBalls=120-balls;

        return {

            answer:

                "Assuming "+teams[0]+

                " are batting first against "+

                teams[1]+

                ", the model estimates a final score of about "+

                predicted+

                " runs. "+

                "That is approximately "+

                remainingRuns+

                " more runs from "+

                remainingBalls+

                " balls. "+

                "The current run rate is "+

                runRate+

                " runs per over. "+

                "This is an estimate, not a guaranteed result.",

            source:"ml-innings",

            language:"English",

            prediction:predicted,

            model:result.model,

            currentScore:runs,

            wickets,

            remainingRuns,

            remainingBalls,

            runRate,

            team:teams[0],

            opposition:teams[1],

            used:{

                machineLearning:true,

                match:false,

                player:false

            }

        };

    }catch(error){

        console.error(

            "Assistant innings prediction failed:",

            error.message

        );

        return response(

            "I could not verify a prediction right now. "+

            "Please check the machine learning service.",

            "ml-unavailable"

        );

    }

}

module.exports={

    answerPrediction,

    predictionRequest,

    clean

};
