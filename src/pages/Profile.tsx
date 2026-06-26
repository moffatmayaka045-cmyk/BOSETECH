import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { userService } from "@/lib/firebaseService";

export default function ProfilePage() {
  const { userProfile, refreshProfile } = useAuth();
  const { register, handleSubmit, reset } = useForm<any>();

  useEffect(() => {
    if (userProfile) {
      reset({
        name: userProfile.name,
        phone: userProfile.phone || "",
        address: userProfile.address || "",
        profilePhoto: userProfile.profilePhoto || "",
      });
    }
  }, [userProfile, reset]);

  const onSubmit = async (data: any) => {
    if (!userProfile) return;
    try {
      await userService.updateProfile(userProfile.uid, {
        name: data.name,
        phone: data.phone,
        address: data.address,
        profilePhoto: data.profilePhoto,
      });
      await refreshProfile();
      toast.success("Profile updated");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update profile");
    }
  };

  return (
    <DashboardLayout title="My Profile">
      <PageHeader title="Profile" subtitle="View and update your profile information." breadcrumb={["Profile"]} />

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg p-6">
        <div className="space-y-4">
          <div>
            <Label>Full name</Label>
            <Input {...register("name")} />
          </div>
          <div>
            <Label>Phone</Label>
            <Input {...register("phone")} />
          </div>
          <div>
            <Label>Address</Label>
            <Input {...register("address")} />
          </div>
          <div>
            <Label>Profile photo (URL)</Label>
            <Input {...register("profilePhoto")} />
          </div>
          <div className="flex justify-end">
            <Button type="submit">Save</Button>
          </div>
        </div>
      </form>
    </DashboardLayout>
  );
}
