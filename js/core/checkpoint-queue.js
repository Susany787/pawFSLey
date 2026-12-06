import { api, listPendingProgressEvents, removePendingProgressEvents, savePendingProgressEvent } from "./cloud-client.js";

export function createCheckpointQueue(account, { current, revision, apply, failed }, storage = {
  list:listPendingProgressEvents, save:savePendingProgressEvent, remove:removePendingProgressEvents,
}, request = api) {
  const pending = [];
  const durable = new Map();
  const replayRevisions = new Map();
  let error, rejectedLevel, lastTime = 0, loading;
  let writes = Promise.resolve(), work = Promise.resolve();

  async function load() {
    loading ??= storage.list(account).then(rows => {
      pending.unshift(...rows.map(row => row.event));
      for (const {event,createdAt} of rows) {
        lastTime=Math.max(lastTime,createdAt);
        if (Number.isInteger(event.revision)) replayRevisions.set(event.eventId,event.revision);
      }
    }).catch(reason => { loading=undefined; throw reason; });
    await loading;
  }
  function stop(reason) {
    error = reason;
    if (current()) failed(reason);
  }
  function schedule(job) {
    work = work.then(async () => {
      if (current() && !error) await job();
    }).catch(stop);
  }
  async function reconcile() {
    const snapshot = await request("/me/progress","GET",undefined,account);
    if (!current()) return;
    await writes;
    const ids = pending.filter(e => e.levelId === rejectedLevel).map(e => e.eventId);
    await storage.remove(account,ids);
    for (let i=pending.length-1;i>=0;i--) {
      if (pending[i].levelId!==rejectedLevel) continue;
      replayRevisions.delete(pending[i].eventId);
      pending.splice(i,1);
    }
    rejectedLevel = undefined;
    if (current()) apply(snapshot,pending);
  }
  async function flush() {
    await load();
    while (current() && !error && pending.length) {
      const event = pending[0];
      await durable.get(event.eventId);
      if (error) return;
      let result;
      for (let attempt=0;attempt<4;attempt++) {
        if (!current()) return;
        try {
          const base=replayRevisions.get(event.eventId) ?? revision();
          result = await request("/me/progress/events","POST",{...event,revision:base},account);
          break;
        } catch (reason) {
          if (!current()) return;
          if (reason.message==="stale_checkpoint" && attempt<3) {
            const snapshot = await request("/me/progress","GET",undefined,account);
            if (!current()) return;
            replayRevisions.delete(event.eventId);
            const remote = snapshot.levelProgress[event.levelId];
            apply(snapshot,pending);
            if (remote) {
              for (const key of ["highestStepIndex","storyFurthest","lessonFurthest"])
                event.checkpoint[key]=Math.max(event.checkpoint[key],remote[key]);
            } else if (snapshot.completedLevels.includes(event.levelId)) {
              failed(reason);
              rejectedLevel=event.levelId;
              await reconcile();
              throw reason;
            }
            continue;
          }
          if ((reason.name==="TimeoutError" || !reason.status || reason.status>=500) && attempt<3) {
            await new Promise(resolve=>setTimeout(resolve,150*(attempt+1)));
            continue;
          }
          if (reason.status===422 || reason.status===403 || reason.status===409 && reason.message!=="stale_checkpoint") {
            failed(reason);
            rejectedLevel=event.levelId;
            await reconcile();
          }
          throw reason;
        }
      }
      if (!current()) return;
      await storage.remove(account,[event.eventId]);
      replayRevisions.delete(event.eventId);
      pending.shift();
      if (current()) apply(result,pending);
    }
  }
  schedule(flush);
  return {
    add(event) {
      if (error || rejectedLevel!==undefined) return;
      const base=revision();
      pending.push(event);
      writes = writes.then(async () => {
        await load();
        lastTime=Math.max(Date.now(),lastTime+1);
        await storage.save(account,{...event,revision:base},lastTime);
      }).catch(stop);
      durable.set(event.eventId,writes);
      writes.then(()=>durable.delete(event.eventId));
      schedule(flush);
    },
    async wait() {
      let observed;
      do { observed=work; await observed; } while (observed!==work);
      if (!current()) throw new Error("session_changed");
      if (error) throw error;
    },
    async retry() {
      await work;
      if (!current()) throw new Error("session_changed");
      error=undefined;
      schedule(async () => {
        if (rejectedLevel!==undefined) await reconcile();
        await flush();
      });
      await this.wait();
    },
  };
}
