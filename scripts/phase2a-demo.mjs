import http from "node:http";
import { mkdirSync } from "node:fs";
import { Readable } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer } from "../server.js";
import { handleApi } from "../worker/api.js";
import { openDemoDatabase } from "./phase2a-sqlite.mjs";

export function createDemoServer(env) {
  const assets = createServer();
  return http.createServer(async (req,res) => {
    const host = "localhost:"+req.socket.localPort;
    if (req.headers.host !== host || !req.url.startsWith("/") || req.url.startsWith("//")) {
      res.writeHead(403).end();
      return;
    }
    if (!req.url.startsWith("/api/")) {
      assets.emit("request",req,res);
      return;
    }
    try {
      const headers = new Headers(req.headers);
      headers.delete("CF-Connecting-IP");
      const hasBody = !["GET","HEAD"].includes(req.method);
      const request = new Request("http://"+host+req.url,{method:req.method,headers,
        ...(hasBody ? {body:Readable.toWeb(req),duplex:"half"} : {})});
      const reply = await handleApi(request,env);
      res.writeHead(reply.status,Object.fromEntries(reply.headers));
      res.end(Buffer.from(await reply.arrayBuffer()));
    } catch {
      res.writeHead(500,{"Cache-Control":"no-store"}).end();
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const AUTH_PEPPER = process.env.PAW_DEMO_PEPPER;
  if (!AUTH_PEPPER || AUTH_PEPPER.length < 32) throw new Error("Set PAW_DEMO_PEPPER using the Phase 2A runbook.");
  const directory = new URL("../.wrangler/paw-demo/",import.meta.url);
  mkdirSync(directory,{recursive:true});
  const DB = openDemoDatabase(fileURLToPath(new URL("game.sqlite",directory)));
  createDemoServer({DB,AUTH_PEPPER}).listen(8789,"127.0.0.1",() => console.log("http://localhost:8789/?cloud-test=1"));
}
