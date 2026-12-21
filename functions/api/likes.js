function json(data,status=200){
  return new Response(JSON.stringify(data),{
    status,
    headers:{
      "Content-Type":"application/json; charset=utf-8",
      "Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff"
    }
  });
}

export async function onRequest({request,env}){
  const db=env.GAMING_VISITOR_DB;
  if(!db)return json({error:"Gaming database is not configured."},503);

  const url=new URL(request.url);
  const origin=request.headers.get("Origin");
  if(origin&&origin!==url.origin)return json({error:"Forbidden origin."},403);

  if(request.method==="GET"){
    try{
      const row=await db.prepare("SELECT COUNT(*) AS total FROM gaming_likes").first();
      return json({total:Number(row?.total||0)});
    }catch{
      return json({error:"Like table is not ready. Run gaming-likes-schema.sql in D1."},503);
    }
  }

  if(request.method!=="POST"){
    return new Response(JSON.stringify({error:"Method not allowed."}),{
      status:405,
      headers:{"Content-Type":"application/json; charset=utf-8","Allow":"GET, POST","Cache-Control":"no-store"}
    });
  }

  let body;
  try{body=await request.json();}catch{return json({error:"Invalid JSON."},400);}
  const browserId=typeof body?.browserId==="string"?body.browserId:"";
  if(!/^[a-f0-9-]{30,40}$/i.test(browserId))return json({error:"Invalid browser ID."},400);

  try{
    await db.prepare("INSERT OR IGNORE INTO gaming_likes (browser_id) VALUES (?)").bind(browserId).run();
    const row=await db.prepare("SELECT COUNT(*) AS total FROM gaming_likes").first();
    return json({ok:true,total:Number(row?.total||0)});
  }catch{
    return json({error:"Could not save your like. Please try again."},500);
  }
}
