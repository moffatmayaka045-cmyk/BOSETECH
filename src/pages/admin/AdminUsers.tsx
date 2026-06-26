import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { teacherService } from "@/lib/firebaseService";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

type Form = z.infer<typeof schema>;

export default function AdminUsers() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });

  const onOpen = () => {
    reset({ name: "", email: "", password: "" });
    setOpen(true);
  };

  const onSubmit = async (data: Form) => {
    setSaving(true);
    try {
      await teacherService.create({
        name: data.name,
        email: data.email,
        phone: "",
        address: "",
        teacherId: `TCH-${Date.now()}`,
        qualification: "",
        department: "",
        subjects: [],
        assignedCourses: [],
        joinDate: new Date().toISOString().split("T")[0],
        role: "teacher",
        isActive: true,
      }, data.password);

      toast.success("Teacher account created successfully");
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create teacher account");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Teacher Accounts">
      <PageHeader
        title="Teacher Accounts"
        subtitle="Only admins can create teacher accounts. Parent accounts are created automatically when adding students."
        breadcrumb={["Admin", "Users"]}
        actions={<Button onClick={onOpen}>Create Teacher</Button>}
      />

      <div className="p-6 text-sm text-muted-foreground">Use the button above to create new teacher accounts. Students and parents are managed through their own admin flows.</div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Create account</SheetTitle>
            <SheetDescription>Only admins can create new accounts.</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label>Full name</Label>
              <Input {...register("name")} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Email address</Label>
              <Input {...register("email")} type="email" />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input {...register("password")} type="password" />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>


            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create Account"}</Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </DashboardLayout>
  );
}
