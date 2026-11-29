// The one Workers runtime module the Worker imports, typed by hand so the
// repo needs no @cloudflare/workers-types.
declare module "cloudflare:email" {
  export class EmailMessage {
    constructor(from: string, to: string, raw: string);
  }
}
