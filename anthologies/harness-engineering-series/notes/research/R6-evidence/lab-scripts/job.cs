using System; using System.Runtime.InteropServices; using System.Diagnostics;
public static class Job {
 [StructLayout(LayoutKind.Sequential)] struct BASIC { public long a,b; public uint LimitFlags; public UIntPtr min,max; public uint ActiveProcessLimit; public UIntPtr Aff; public uint Prio,Sched; }
 [StructLayout(LayoutKind.Sequential)] struct IO { public ulong a,b,c,d,e,f; }
 [StructLayout(LayoutKind.Sequential)] struct EXT { public BASIC B; public IO I; public UIntPtr ProcMem, JobMem, PeakProc, PeakJob; }
 [DllImport("kernel32.dll")] static extern IntPtr CreateJobObject(IntPtr a, string n);
 [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr j, int c, ref EXT i, int len);
 [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr j, IntPtr p);
 public static string Run(string exe, string args, uint procLimit) {
  IntPtr j = CreateJobObject(IntPtr.Zero, null); EXT e = new EXT(); e.B.LimitFlags = 0x8 | 0x2000; e.B.ActiveProcessLimit = procLimit; // ACTIVE_PROCESS | KILL_ON_JOB_CLOSE
  if (!SetInformationJobObject(j, 9, ref e, Marshal.SizeOf(e))) return "setinfo fail " + Marshal.GetLastWin32Error();
  var p = new Process(); p.StartInfo.FileName = exe; p.StartInfo.Arguments = args; p.StartInfo.UseShellExecute = false; p.StartInfo.RedirectStandardOutput = true; p.StartInfo.RedirectStandardError = true;
  p.Start(); bool ok = AssignProcessToJobObject(j, p.Handle); string o = p.StandardOutput.ReadToEnd() + p.StandardError.ReadToEnd(); p.WaitForExit(); return "assigned=" + ok + " exit=" + p.ExitCode + " out=" + o.Trim().Replace("\r\n"," | ");
 }
}
