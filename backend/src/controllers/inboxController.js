const mongoose=require("mongoose");
const Match=require("../models/Match");
const User=require("../models/User");
const {valid,advance}=require("../services/inbox");
const Inbox=mongoose.model("CricketInbox",new mongoose.Schema({
  _id:mongoose.Schema.Types.ObjectId, revision:Number,
  settings:mongoose.Schema.Types.Mixed, items:[mongoose.Schema.Types.Mixed], states:[mongoose.Schema.Types.Mixed]
},{versionKey:false}));

module.exports=async function inbox(req,res) {
  res.set("Cache-Control","no-store");
  if(!valid(req.body)) return res.status(400).json({message:"Invalid notification request."});
  const uid=req.user.userId;
  try {
    for(let attempt=0;attempt<4;attempt++) {
      const old=await Inbox.findById(uid).lean();
      const user=await User.findById(uid).select("favorites isActive").lean();
      if(!user?.isActive) return res.status(401).json({message:"Sign in again."});
      const filters=[];
      if(user.favorites?.matches?.length) filters.push({matchId:{$in:user.favorites.matches}});
      if(user.favorites?.teams?.length && old?.settings?.teams!==false)
        filters.push({teams:{$in:user.favorites.teams}});
      const matches=filters.length ? await Match.find({$or:filters})
        .select("matchId name status score matchStarted matchEnded lastSyncedAt")
        .sort({lastSyncedAt:-1,_id:-1}).limit(100).lean() : [];
      const data=advance(old,req.body,matches);
      if(old && JSON.stringify([old.states,old.settings,old.items])===JSON.stringify([data.states,data.settings,data.items]))
        return res.json({success:true,data:{items:data.items,settings:data.settings,tracked:data.states.length}});
      if(old) {
        const result=await Inbox.updateOne({_id:uid,revision:old.revision},{$set:data,$inc:{revision:1}});
        if(!result.matchedCount) continue;
      } else {
        try {await Inbox.create({_id:uid,...data,revision:1});}
        catch(err){if(err.code===11000) continue;throw err;}
      }
      return res.json({success:true,data:{items:data.items,settings:data.settings,tracked:data.states.length}});
    }
    return res.status(409).json({message:"Inbox changed. Refresh and try again."});
  } catch {
    return res.status(503).json({message:"Notifications are temporarily unavailable."});
  }
};
