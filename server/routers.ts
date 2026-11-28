import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { buildSummary, chatGuidance } from "./mediguide";
import { doctorSearch, addReport, facets, getByIds, refreshOsm, searchFacilities, sourceStatus } from "./directory";

const Msgs = z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(60);

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  directory: router({
    search: publicProcedure.input(z.object({
      q: z.string().max(100).optional(), category: z.enum(["hospital", "clinic", "diagnostic", "pharmacy"]).optional(),
      locality: z.string().max(150).optional(), speciality: z.string().max(60).optional(),
      hasPhone: z.boolean().optional(), hasHours: z.boolean().optional(), hasAddress: z.boolean().optional(),
      page: z.number().int().min(0).max(500).default(0), pageSize: z.number().int().min(1).max(48).default(24),
      near: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(), mapMode: z.boolean().optional(),
    })).query(({ input }) => searchFacilities(input)),
    doctorSearch: publicProcedure.input(z.object({ speciality: z.string().max(40), locality: z.string().max(80).optional() })).query(({ input }) => doctorSearch(input)),
    facets: publicProcedure.query(() => facets()),
    byIds: publicProcedure.input(z.object({ ids: z.array(z.string().max(64)).max(100) })).query(({ input }) => getByIds(input.ids)),
    status: publicProcedure.query(() => sourceStatus()),
    refresh: publicProcedure.mutation(() => refreshOsm("manual")),
    report: publicProcedure.input(z.object({
      facilityId: z.string().max(64), reason: z.enum(["wrong_phone", "wrong_address", "closed", "wrong_location", "wrong_category", "duplicate", "other"]),
      details: z.string().max(1000).optional(),
    })).mutation(async ({ input, ctx }) => { await addReport(ctx.req.ip || "unknown", input); return { ok: true }; }),
  }),
  ai: router({
    chat: publicProcedure
      .input(z.object({ messages: Msgs, context: z.string().max(1500).default("") }))
      .mutation(({ input }) => chatGuidance(input.messages, input.context)),
    summary: publicProcedure
      .input(z.object({ messages: Msgs, profile: z.string().max(1500).default(""), guidance: z.any().nullable() }))
      .mutation(({ input }) => buildSummary(input.messages, input.profile, input.guidance)),
  }),
  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
