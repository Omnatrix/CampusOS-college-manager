import { NextResponse } from "next/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { createClient as createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const serverClient = await createServerSupabase();
    const {
      data: { user },
    } = await serverClient.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: callerProfile } = await serverClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (callerProfile?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Admin role required." },
        { status: 403 }
      );
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!serviceRoleKey || !supabaseUrl) {
      return NextResponse.json(
        {
          error:
            "SUPABASE_SERVICE_ROLE_KEY is not configured. Create users via Supabase Dashboard or Sign Up.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      email: string;
      password: string;
      fullName: string;
      role: string;
      departmentId?: string | null;
      rollOrEmpId?: string | null;
      semester?: number | null;
      mustChangePassword?: boolean;
    };

    if (!body.email || !body.password || !body.fullName || !body.role) {
      return NextResponse.json(
        { error: "email, password, fullName, and role are required." },
        { status: 400 }
      );
    }

    const adminClient = createSupabaseAdmin(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email: body.email.trim(),
        password: body.password,
        email_confirm: true,
        user_metadata: {
          full_name: body.fullName.trim(),
          role: body.role,
          roll_or_emp_id: body.rollOrEmpId ?? null,
          semester: body.semester ? String(body.semester) : null,
          must_change_password: body.mustChangePassword ?? true,
        },
      });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: createError?.message ?? "Failed to create auth user." },
        { status: 400 }
      );
    }

    // Ensure profile reflects department_id & metadata
    await adminClient
      .from("profiles")
      .update({
        full_name: body.fullName.trim(),
        role: body.role,
        department_id: body.departmentId ?? null,
        roll_or_emp_id: body.rollOrEmpId ?? null,
        semester: body.semester ?? null,
        must_change_password: body.mustChangePassword ?? true,
      })
      .eq("id", created.user.id);

    return NextResponse.json({ id: created.user.id }, { status: 201 });
  } catch (err) {
    console.error("Error in /api/admin/users:", err);
    return NextResponse.json(
      { error: "Internal server error while creating user." },
      { status: 500 }
    );
  }
}
