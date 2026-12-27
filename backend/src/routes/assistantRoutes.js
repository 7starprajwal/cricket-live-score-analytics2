const express = require("express");
const { chat } = require("../controllers/assistantController");

const router = express.Router();

const {
  authMiddleware
} = require("../middleware/authMiddleware");

// AI WEBSITE INTEGRATION 5E.4C
// Verify supplied credentials and preserve guest questions.

router.post("/chat", (req, res, next) => {

  if (req.headers.authorization === undefined) {

    return next();

  }

  return authMiddleware(req, res, next);

}, chat);



// ============================================================
// CRICKET MULTILINGUAL VOICE 6B
// ============================================================

const cricketSpeech = require(
    "../services/assistantVoiceService"
);

const {
    rateLimit: cricketVoiceRateLimit
} = require("express-rate-limit");

const voiceLimiter = cricketVoiceRateLimit({

    windowMs: 60 * 1000,

    limit: 24,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

        success: false,

        message: "Voice request limit reached. Wait a minute."

    }

});

router.post(

    "/voice",

    // CRICKET VOICE AUTH 6O1
    authMiddleware,

    voiceLimiter,

    async (req,res)=>{

        // Local college demonstration endpoint.

        const allowedAddresses = [

            "127.0.0.1",

            "::1",

            "::ffff:127.0.0.1"

        ];

        if(
            !allowedAddresses.includes(
                req.socket.remoteAddress
            )
        ){

            return res.status(403).json({

                success:false,

                message:"Voice service is local only."

            });

        }

        const {

            mode,

            text,

            lang

        }=req.body||{};

        if(

            !["input","reply"].includes(mode) ||

            typeof lang!=="string" ||

            !Object.hasOwn(
                cricketSpeech.LANGUAGES,
                lang
            ) ||

            typeof text!=="string" ||

            !text.trim() ||

            text.length>(mode==="input"?500:2000)

        ){

            return res.status(400).json({

                success:false,

                message:"Invalid voice request."

            });

        }

        res.set("Cache-Control","no-store");

        try{

            if(mode==="input"){

                const question =
                    await cricketSpeech.translateQuestion(
                        text,
                        lang
                    );

                return res.json({

                    success:true,

                    line:question

                });

            }

            const result =
                await cricketSpeech.speakAnswer(

                    text,

                    lang

                );

            return res.json({

                success:true,

                language:result.language,

                languageCode:result.languageCode,

                mimeType:result.mimeType,

                audio:result.audio

            });

        }catch(error){

            console.error(
                "AI voice error:",
                error.status||502,
                error.message
            );

            const limited=error.status===429;

            return res.status(
                limited?429:502
            ).json({

                success:false,

                message:limited

                    ? "Voice quota reached. Please try later."

                    : "Translation or voice generation failed."

            });

        }

    }

);


module.exports = router;