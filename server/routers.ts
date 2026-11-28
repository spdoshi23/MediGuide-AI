import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { buildSummary, chatGuidance } from "./mediguide";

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
