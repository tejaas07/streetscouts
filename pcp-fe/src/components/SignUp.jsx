"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

import { registerSchema } from "@/utils/Validators";
import { registerUser } from "@/services/authService";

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
import { persistAuthSession } from "@/lib/authSession";

export function SignupForm(props) {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "DRIVER",
    },
  });

  const onSubmit = async (values) => {
    try {
      const data = await registerUser(values);

      persistAuthSession(data, values.role);
      alert("Account created successfully!");
      router.push("/dashboard/booking");
    } catch (error) {
      alert(error.response?.data?.message || "Registration failed");
    }
  };

  return (
    <Card {...props}>
      <CardHeader>
        <CardTitle>Create an account</CardTitle>

        <CardDescription>
          Enter your information below to create your account.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field>
              <FieldLabel>Register As</FieldLabel>

              <RadioGroup
                value={watch("role")}
                onValueChange={(value) => setValue("role", value)}
                className="flex gap-8"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="DRIVER" id="driver" />
                  <label htmlFor="driver">Driver</label>
                </div>

                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="STATION_OWNER" id="station-owner" />
                  <label htmlFor="station-owner">Station Owner</label>
                </div>
              </RadioGroup>

              {errors.role && (
                <p className="text-sm text-red-500">{errors.role.message}</p>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="name">Full Name</FieldLabel>

              <Input id="name" placeholder="John Doe" {...register("name")} />

              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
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

              <FieldDescription>
                We&apos;ll use this email to contact you.
              </FieldDescription>

              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>

              <Input id="password" type="password" {...register("password")} />

              <FieldDescription>
                Must be at least 6 characters.
              </FieldDescription>

              {errors.password && (
                <p className="text-sm text-red-500">
                  {errors.password.message}
                </p>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="confirmPassword">
                Confirm Password
              </FieldLabel>

              <Input
                id="confirmPassword"
                type="password"
                {...register("confirmPassword")}
              />

              <FieldDescription>Re-enter your password.</FieldDescription>

              {errors.confirmPassword && (
                <p className="text-sm text-red-500">
                  {errors.confirmPassword.message}
                </p>
              )}
            </Field>

            <Field>
              <Button className="w-full" type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating Account..." : "Create Account"}
              </Button>

              <FieldDescription className="mt-4 text-center">
                Already have an account?{" "}
                <Link href="/login" className="underline">
                  Sign In
                </Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
