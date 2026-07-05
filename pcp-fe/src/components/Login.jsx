"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@/utils/Validators";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { loginUser } from "@/services/authService";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function LoginForm({ className, ...props }) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      role: "DRIVER",
    },
  });

  const router = useRouter();

  const onSubmit = async (values) => {
    try {
      const data = await loginUser(values);

      console.log(data.user);

      localStorage.setItem("token", data.user.token);
      localStorage.setItem("user", JSON.stringify(data.user.user));

      console.log(data.user.user);

      router.push("/dashboard");
    } catch (error) {
      console.error(error);

      alert(error.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Login to your account</CardTitle>

          <CardDescription>Enter your credentials to continue.</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field>
                <FieldLabel>Login As</FieldLabel>

                <RadioGroup
                  value={watch("role")}
                  onValueChange={(value) => setValue("role", value)}
                  className="flex gap-8 pt-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="DRIVER" id="driver" />
                    <label htmlFor="driver" className="text-sm font-medium">
                      Driver
                    </label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="STATION_OWNER" id="station-owner" />
                    <label
                      htmlFor="station-owner"
                      className="text-sm font-medium"
                    >
                      Station Owner
                    </label>
                  </div>
                </RadioGroup>

                {errors.role && (
                  <p className="text-sm text-red-500">{errors.role.message}</p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>

                <Input
                  id="email"
                  type="email"
                  placeholder="john@example.com"
                  {...register("email")}
                />

                {errors.email && (
                  <p className="text-sm text-red-500">{errors.email.message}</p>
                )}
              </Field>

              <Field>
                <div className="flex items-center">
                  <FieldLabel htmlFor="password">Password</FieldLabel>

                  <a href="#" className="ml-auto text-sm hover:underline">
                    Forgot Password?
                  </a>
                </div>

                <Input
                  id="password"
                  type="password"
                  {...register("password")}
                />

                {errors.password && (
                  <p className="text-sm text-red-500">
                    {errors.password.message}
                  </p>
                )}
              </Field>

              <Field>
                <Button
                  className="w-full"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Logging in..." : "Login"}
                </Button>

                <Button className="w-full mt-2" variant="outline" type="button">
                  Login with Google
                </Button>

                <FieldDescription className="mt-4 text-center">
                  Don`t have an account?{" "}
                  <Link href="/" className="underline">
                    Sign up
                  </Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
