import { Global, Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OnboardingController } from "./onboarding.controller";
import { OrganizationController } from "./organization.controller";
import { SessionCache } from "./session-cache";
import { SessionMiddleware } from "./session.middleware";

@Global()
@Module({
  controllers: [AuthController, OnboardingController, OrganizationController],
  providers: [AuthService, SessionCache, SessionMiddleware],
  exports: [AuthService, SessionCache, SessionMiddleware],
})
export class AuthModule {}
