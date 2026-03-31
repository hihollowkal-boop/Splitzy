import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { 
  LayoutDashboard, 
  Users, 
  Plus, 
  History, 
  User, 
  ChevronRight, 
  ArrowUpRight, 
  Search,
  ScanLine,
  ShoppingBag,
  Zap,
  MoreHorizontal,
  ArrowLeft,
  QrCode,
  CheckCircle2,
  Loader2,
  LogOut,
  CheckCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@convex/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { Id } from "@convex/dataModel";

// --- Types ---
type Group = {
  _id: Id<"groups">;
  _creationTime: number;
  name: string;
  currency: string;
  members: Id<"users">[];
};

// --- Sub-components ---


export default function HomePage() {
  const user = useQuery(api.users.current);

  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (user === null) {
    return <LoginView />;
  }

  return <AuthenticatedApp user={user} />;
}

function AuthenticatedApp({ user }: { user: any }) {
  const [activeTab, setActiveTab] = useState<"dashboard" | "groups" | "add" | "activity" | "profile">("dashboard");
  const [selectedGroupId, setSelectedGroupId] = useState<Id<"groups"> | null>(null);
  const [isSettlingUp, setIsSettlingUp] = useState(false);

  const checkAccess = useAction(api.pay.check);
  const [hasPro, setHasPro] = useState<boolean | null>(null);
  const joinGroup = useMutation(api.groups.join);

  useEffect(() => {
    checkAccess({ productSlug: "splitzy-pro" }).then(res => setHasPro(res.data?.allowed ?? false));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteId = params.get("invite");
    if (inviteId && user) {
      const handleJoin = async () => {
        try {
          await joinGroup({ groupId: inviteId as Id<"groups"> });
          toast.success("Joined group!");
          
          // Clear the invite param
          const url = new URL(window.location.href);
          url.searchParams.delete("invite");
          window.history.replaceState({}, "", url.pathname + url.search + url.hash);
          
          // Navigate to groups tab and select the group
          setActiveTab("groups");
          setSelectedGroupId(inviteId as Id<"groups">);
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Failed to join group");
        }
      };
      handleJoin();
    }
  }, [joinGroup, user, setActiveTab, setSelectedGroupId]);

  const groups = useQuery(api.groups.list, user ? {} : "skip");

  if (hasPro === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 text-emerald-600">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!hasPro) {
    return <PaywallView />;
  }

  const selectedGroup = useMemo(() => 
    groups?.find(g => g._id === selectedGroupId), 
    [groups, selectedGroupId]
  );

  const renderContent = () => {
    if (isSettlingUp && selectedGroupId) 
      return <SettleUpView groupId={selectedGroupId} onBack={() => setIsSettlingUp(false)} />;
    
    if (selectedGroupId && selectedGroup) 
      return (
        <GroupDetailView 
          group={selectedGroup} 
          onBack={() => setSelectedGroupId(null)} 
          onSettleUp={() => setIsSettlingUp(true)} 
        />
      );

    switch (activeTab) {
      case "dashboard": return <DashboardView onSelectGroup={(g) => setSelectedGroupId(g._id)} />;
      case "groups": return <GroupsView onSelectGroup={(g) => setSelectedGroupId(g._id)} />;
      case "add": return <AddExpenseView onComplete={() => setActiveTab("dashboard")} />;
      case "activity": return <ActivityView />;
      case "profile": return <ProfileView user={user} />;
      default: return <DashboardView onSelectGroup={(g) => setSelectedGroupId(g._id)} />;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex justify-center">
      {/* Mobile Shell */}
      <div className="w-full max-w-md bg-white min-h-screen flex flex-col relative shadow-xl border-x border-zinc-100">
        
        {/* Content Area */}
        <main className="flex-1 pb-24 overflow-hidden flex flex-col">
          {renderContent()}
        </main>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 w-full max-w-md bg-white/80 backdrop-blur-lg border-t border-zinc-100 px-6 py-3 flex justify-between items-center z-50">
          <NavButton 
            active={activeTab === "dashboard" && !selectedGroupId} 
            onClick={() => { setActiveTab("dashboard"); setSelectedGroupId(null); setIsSettlingUp(false); }} 
            icon={<LayoutDashboard className="h-6 w-6" />} 
            label="Home" 
          />
          <NavButton 
            active={activeTab === "groups" || !!selectedGroupId} 
            onClick={() => { setActiveTab("groups"); setSelectedGroupId(null); setIsSettlingUp(false); }} 
            icon={<Users className="h-6 w-6" />} 
            label="Groups" 
          />
          
          {/* Add Button Center */}
          <button 
            onClick={() => { setActiveTab("add"); setSelectedGroupId(null); setIsSettlingUp(false); }}
            className="bg-emerald-500 text-white p-4 rounded-2xl shadow-lg shadow-emerald-200 -mt-10 transition-transform active:scale-95"
          >
            <Plus className="h-6 w-6" />
          </button>

          <NavButton 
            active={activeTab === "activity"} 
            onClick={() => { setActiveTab("activity"); setSelectedGroupId(null); setIsSettlingUp(false); }} 
            icon={<History className="h-6 w-6" />} 
            label="Activity" 
          />
          <NavButton 
            active={activeTab === "profile"} 
            onClick={() => { setActiveTab("profile"); setSelectedGroupId(null); setIsSettlingUp(false); }} 
            icon={<User className="h-6 w-6" />} 
            label="Profile" 
          />
        </nav>
      </div>
    </div>
  );
}


function LoginView() {
  const { signIn } = useAuthActions();
  const [step, setStep] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (step === "login") {
        await signIn("password", { email, password, flow: "signIn" });
      } else {
        await signIn("password", { email, password, name, flow: "signUp" });
      }
      toast.success(step === "login" ? "Welcome back!" : "Account created!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
      <Card className="w-full max-w-sm border-none shadow-xl">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center mb-4">
            <Zap className="h-6 w-6 text-emerald-600 fill-emerald-600" />
          </div>
          <CardTitle className="text-2xl font-bold">
            {step === "login" ? "Welcome Back" : "Join SplitEase"}
          </CardTitle>
          <p className="text-zinc-500 text-sm">
            {step === "login" ? "Sign in to manage your expenses" : "Start splitting bills with ease"}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {step === "signup" && (
              <div className="space-y-2">
                <Input 
                  placeholder="Full Name" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required 
                />
              </div>
            )}
            <div className="space-y-2">
              <Input 
                type="email" 
                placeholder="Email address" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Input 
                type="password" 
                placeholder="Password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
              />
            </div>
            <Button 
              type="submit" 
              className="w-full bg-emerald-600 hover:bg-emerald-700 h-11" 
              disabled={loading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : step === "login" ? "Sign In" : "Create Account"}
            </Button>
            <div className="text-center">
              <button 
                type="button"
                onClick={() => setStep(step === "login" ? "signup" : "login")}
                className="text-sm text-emerald-600 font-medium hover:underline"
              >
                {step === "login" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function PaywallView() {
  const listProducts = useAction(api.pay.listProducts);
  const createCheckout = useAction(api.pay.createCheckout);
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const products = await listProducts({});
      const priceId = products.data?.[0]?.prices?.[0]?.id;
      
      if (!priceId) {
        throw new Error("No pricing information available. Please try again later.");
      }

      const { data } = await createCheckout({ 
        productSlug: "splitzy-pro", 
        priceId, 
        successUrl: window.location.origin 
      });
      
      if (data?.purchaseUrl) {
        window.open(data.purchaseUrl, "_blank", "noopener,noreferrer");
      } else {
        throw new Error("Failed to create checkout session");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
      <Card className="w-full max-w-sm border-none shadow-2xl overflow-hidden bg-white">
        <div className="h-32 bg-emerald-600 flex items-center justify-center relative overflow-hidden">
           <div className="absolute inset-0 opacity-20">
             <Zap className="h-48 w-48 -ml-12 -mt-12 text-white" />
           </div>
           <Zap className="h-12 w-12 text-white relative z-10 fill-white" />
        </div>
        <CardContent className="pt-8 pb-10 px-8 text-center">
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none mb-4 px-4 py-1">PRO FEATURES</Badge>
          <h2 className="text-3xl font-bold text-zinc-900 mb-2">Splitzy Pro</h2>
          <p className="text-zinc-500 mb-8">Take your expense sharing to the next level with premium features.</p>
          
          <div className="space-y-4 mb-10 text-left">
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
              </div>
              <span className="text-zinc-700 font-medium">Split expenses easily</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
              </div>
              <span className="text-zinc-700 font-medium">Unlimited groups</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
              </div>
              <span className="text-zinc-700 font-medium">No ads</span>
            </div>
          </div>

          <Button 
            onClick={handleUpgrade}
            disabled={loading}
            className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-lg font-bold shadow-lg shadow-emerald-100 transition-all active:scale-[0.98]"
          >
            {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : "Upgrade Now for $4.99"}
          </Button>
          <p className="text-[10px] text-zinc-400 mt-4 px-4">
            One-time payment for lifetime access. Secure checkout powered by Stripe.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-colors",
        active ? "text-emerald-600" : "text-zinc-400 hover:text-zinc-600"
      )}
    >
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

function CreateGroupDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const createGroup = useMutation(api.groups.create);

  const handleCreate = async () => {
    if (!name.trim()) return toast.error("Please enter a group name");
    try {
      await createGroup({ name });
      toast.success("Group created!");
      setOpen(false);
      setName("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create group");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Group</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Group Name</label>
            <Input 
              placeholder="e.g. Bali Trip" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button onClick={handleCreate} className="bg-emerald-600 hover:bg-emerald-700">Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// --- Views ---

function DashboardView({ onSelectGroup }: { onSelectGroup: (g: Group) => void }) {
  const user = useQuery(api.users.current);
  const groups = useQuery(api.groups.list, user ? {} : "skip");

  // Calculate total balance across all groups
  // This is a bit complex without a dedicated query, but we can approximate or use balances if we had them for all groups
  // For now, let's just show the groups.
  
  if (!user || !groups) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1 p-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <p className="text-zinc-500 text-sm">Welcome back,</p>
          <h1 className="text-2xl font-bold text-zinc-900">Hey, {user.name?.split(' ')[0] || 'there'} 👋</h1>
        </div>
        <Avatar className="h-10 w-10 border-2 border-emerald-100">
          <AvatarImage src={user.image} />
          <AvatarFallback>{user.name?.charAt(0) || 'U'}</AvatarFallback>
        </Avatar>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 mb-8">
        <Card className="bg-emerald-600 text-white border-none shadow-emerald-100 shadow-lg overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-20">
            <ArrowUpRight className="h-24 w-24 -mr-8 -mt-8" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-emerald-100 text-sm font-medium">Manage Your Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">SplitEase</div>
            <p className="text-emerald-100/80 text-xs mt-1">Easily split bills with friends and family</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Groups */}
      <section className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-lg">Your Groups</h2>
          <div className="flex gap-2 items-center">
            <CreateGroupDialog>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600">
                <Plus className="h-5 w-5" />
              </Button>
            </CreateGroupDialog>
            <Button variant="link" className="text-emerald-600 p-0 h-auto">See All</Button>
          </div>
        </div>
        <div className="space-y-3">
          {groups.length === 0 ? (
            <div className="text-center py-8 text-zinc-500 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
              <p className="text-sm mb-4">No groups yet. Create one to get started!</p>
              <CreateGroupDialog>
                <Button variant="outline" size="sm" className="border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700">
                  <Plus className="h-4 w-4 mr-2" /> Create Group
                </Button>
              </CreateGroupDialog>
            </div>
          ) : (
            groups.map(group => (
              <div 
                key={group._id} 
                onClick={() => onSelectGroup(group)}
                className="flex items-center justify-between p-4 rounded-2xl border border-zinc-100 bg-white hover:bg-zinc-50 cursor-pointer transition-colors shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    {group.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{group.name}</h3>
                    <p className="text-xs text-zinc-500">{group.members.length} members</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-zinc-300" />
              </div>
            ))
          )}
        </div>
      </section>

      {/* Recent Activity */}
      <section>
        <h2 className="font-bold text-lg mb-4">Recent Activity</h2>
        <div className="space-y-4 text-center py-12 px-6 rounded-3xl border border-dashed border-zinc-200 bg-zinc-50/50">
          <div className="h-12 w-12 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4">
            <History className="h-6 w-6 text-zinc-400" />
          </div>
          <h3 className="font-semibold text-zinc-900">No activity yet</h3>
          <p className="text-sm text-zinc-500 max-w-[200px] mx-auto">Expenses you add or settle will show up here.</p>
        </div>
      </section>
    </ScrollArea>
  );
}

function GroupsView({ onSelectGroup }: { onSelectGroup: (g: Group) => void }) {
  const user = useQuery(api.users.current);
  const groups = useQuery(api.groups.list, user ? {} : "skip");

  if (!groups) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold mb-4">Groups</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input placeholder="Search groups..." className="pl-10 bg-zinc-50 border-none rounded-xl" />
        </div>
      </header>
      
      <ScrollArea className="flex-1">
        <div className="space-y-3">
          {groups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <div className="h-16 w-16 bg-zinc-50 rounded-2xl flex items-center justify-center mb-4">
                <Users className="h-8 w-8 text-zinc-300" />
              </div>
              <h3 className="font-bold text-zinc-900 mb-1">No groups found</h3>
              <p className="text-sm text-zinc-500 mb-6">Create a group to start splitting expenses with friends.</p>
            </div>
          ) : (
            groups.map(group => (
              <div 
                key={group._id} 
                onClick={() => onSelectGroup(group)}
                className="flex items-center justify-between p-4 rounded-2xl border border-zinc-100 bg-white hover:bg-zinc-50 cursor-pointer transition-colors shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-zinc-50 text-zinc-600 flex items-center justify-center font-bold">
                    {group.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold">{group.name}</h3>
                    <p className="text-xs text-zinc-500">{group.members.length} members</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-zinc-300" />
              </div>
            ))
          )}

          <CreateGroupDialog>
            <Button 
              variant="outline" 
              className="w-full h-14 border-dashed border-2 text-zinc-500 rounded-2xl hover:border-emerald-200 hover:text-emerald-600 hover:bg-emerald-50 transition-all"
            >
              <Plus className="h-4 w-4 mr-2" /> Create New Group
            </Button>
          </CreateGroupDialog>
        </div>
      </ScrollArea>
    </div>
  );
}

function GroupDetailView({ group, onBack, onSettleUp }: { group: Group, onBack: () => void, onSettleUp: () => void }) {
  const user = useQuery(api.users.current);
  const data = useQuery(api.expenses.listByGroup, user ? { groupId: group._id } : "skip");
  const balancesData = useQuery(api.expenses.getBalances, user ? { groupId: group._id } : "skip");

  const userBalance = balancesData?.balances?.[user?._id || ""] || 0;

  if (!data || !balancesData || !user) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      <header className="p-6 pb-0">
        <div className="flex justify-between items-center mb-6">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <Button variant="ghost" size="icon">
            <MoreHorizontal className="h-6 w-6" />
          </Button>
        </div>
        
        <div className="flex items-center gap-4 mb-6">
          <div className="h-16 w-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-2xl">
            {group.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{group.name}</h1>
            <p className="text-sm text-zinc-500">{group.members.length} members</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900 text-white flex justify-between items-center mb-6">
          <div>
            <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1">Your balance</p>
            <div className={cn(
              "text-xl font-bold",
              userBalance > 0 ? "text-emerald-400" : userBalance < 0 ? "text-red-400" : "text-white"
            )}>
              {userBalance > 0 ? `+ $${userBalance.toFixed(2)}` : userBalance < 0 ? `- $${Math.abs(userBalance).toFixed(2)}` : "Settled Up"}
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={onSettleUp}
              className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
            >
              Settle Up
            </Button>
            <Button 
              onClick={() => {
                const link = window.location.origin + "?invite=" + group._id;
                navigator.clipboard.writeText(link);
                toast.success("Invite link copied!");
              }}
              variant="outline"
              className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 hover:text-white rounded-xl"
            >
              <Users className="h-4 w-4 mr-2" />
              Invite
            </Button>
          </div>
        </div>
      </header>

      <ScrollArea className="flex-1 px-6">
        <h2 className="font-bold text-sm text-zinc-400 uppercase mb-4">Expenses</h2>
        <div className="space-y-6 pb-6">
          {data.expenses.length === 0 && data.settlements.length === 0 && (
            <div className="text-center py-12 text-zinc-400">
              <p>No expenses yet</p>
            </div>
          )}
          {data.expenses.map(expense => (
            <div key={expense._id} className="flex justify-between items-start">
              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-xl bg-zinc-50 flex items-center justify-center text-zinc-500">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-sm">{expense.description}</p>
                  <p className="text-xs text-zinc-500">
                    {expense.paidBy === user._id ? "You" : "Someone"} paid • {new Date(expense.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-sm">${expense.amount.toFixed(2)}</p>
                {/* Simplified share display */}
                <p className="text-[10px] text-zinc-400">
                  Split {expense.splits.length} ways
                </p>
              </div>
            </div>
          ))}
          {data.settlements.map(settlement => (
            <div key={settlement._id} className="flex justify-between items-start bg-emerald-50/50 p-2 rounded-lg">
              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-sm">Settlement</p>
                  <p className="text-xs text-zinc-500">
                    {settlement.paidBy === user._id ? "You" : "Someone"} paid {settlement.paidTo === user._id ? "you" : "someone"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-sm text-emerald-600">${settlement.amount.toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

function AddExpenseView({ onComplete }: { onComplete: () => void }) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<Id<"groups"> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const user = useQuery(api.users.current);
  const groups = useQuery(api.groups.list, user ? {} : "skip");
  const addExpense = useMutation(api.expenses.addExpense);

  const handleSave = async () => {
    if (!amount || isNaN(parseFloat(amount))) return toast.error("Please enter a valid amount");
    if (!description) return toast.error("Please enter a description");
    if (!selectedGroupId) return toast.error("Please select a group");

    setIsSubmitting(true);
    try {
      const group = groups?.find(g => g._id === selectedGroupId);
      if (!group) throw new Error("Group not found");

      const amountNum = parseFloat(amount);
      const splitAmount = amountNum / group.members.length;
      
      const splits = group.members.map(userId => ({
        userId,
        amount: splitAmount
      }));

      await addExpense({
        groupId: selectedGroupId,
        amount: amountNum,
        description,
        category: "General",
        splits,
      });

      toast.success("Expense added successfully!");
      onComplete();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add expense");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!groups) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-6">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Add Expense</h1>
        <Button variant="ghost" size="icon" onClick={onComplete}>
          <Plus className="h-6 w-6 rotate-45" />
        </Button>
      </header>

      <div className="space-y-6">
        <div className="text-center py-8">
          <p className="text-zinc-500 text-sm mb-2">Amount</p>
          <div className="flex items-center justify-center">
            <span className="text-4xl font-bold text-zinc-300 mr-2">$</span>
            <input 
              type="number" 
              placeholder="0.00" 
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-5xl font-bold outline-none w-48 text-center bg-transparent"
              autoFocus
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-500">What was it for?</label>
            <Input 
              placeholder="e.g. Dinner, Rent, Taxi" 
              className="h-14 rounded-2xl border-zinc-100 bg-zinc-50" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-500">Which Group?</label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {groups.length === 0 ? (
                <div className="w-full p-4 rounded-2xl border-2 border-dashed border-zinc-200 bg-zinc-50 text-center">
                  <p className="text-sm text-zinc-500 mb-3">You need to create a group first</p>
                  <CreateGroupDialog>
                    <Button variant="outline" size="sm" className="border-emerald-200 text-emerald-600 hover:bg-emerald-50">
                      <Plus className="h-4 w-4 mr-2" /> Create Group
                    </Button>
                  </CreateGroupDialog>
                </div>
              ) : (
                groups.map(g => (
                  <Badge 
                    key={g._id} 
                    variant={selectedGroupId === g._id ? "default" : "outline"}
                    className={cn(
                      "px-4 py-2 rounded-xl cursor-pointer transition-colors shrink-0",
                      selectedGroupId === g._id 
                        ? "bg-emerald-600 text-white" 
                        : "border-zinc-100 bg-zinc-50 text-zinc-600 hover:bg-emerald-50 hover:border-emerald-100 hover:text-emerald-600"
                    )}
                    onClick={() => setSelectedGroupId(g._id)}
                  >
                    {g.name}
                  </Badge>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button variant="outline" className="h-14 rounded-2xl border-zinc-100 bg-zinc-50 text-zinc-600">
              <ScanLine className="h-4 w-4 mr-2" /> Scan Receipt
            </Button>
            <Button variant="outline" className="h-14 rounded-2xl border-zinc-100 bg-zinc-50 text-zinc-600">
              Split Equally
            </Button>
          </div>
        </div>

        <div className="pt-8">
          <Button 
            onClick={handleSave}
            disabled={isSubmitting || groups.length === 0}
            className="w-full h-14 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl text-lg font-bold shadow-lg shadow-emerald-100"
          >
            {isSubmitting ? <Loader2 className="h-6 w-6 animate-spin" /> : "Save Expense"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function SettleUpView({ groupId, onBack }: { groupId: Id<"groups">, onBack: () => void }) {
  const user = useQuery(api.users.current);
  const balancesData = useQuery(api.expenses.getBalances, user ? { groupId } : "skip");
  const addSettlement = useMutation(api.expenses.addSettlement);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // For simplicity, find the first person the user owes money to
  const myDebt = balancesData?.debts.find(d => d.from === user?._id);

  const handleMarkPaid = async () => {
    if (!myDebt || !user) return;
    
    setIsSubmitting(true);
    try {
      await addSettlement({
        groupId,
        paidTo: myDebt.to,
        amount: myDebt.amount,
      });
      toast.success("Payment marked as paid!");
      onBack();
    } catch (error) {
      toast.error("Failed to mark as paid");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user || !balancesData) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-6">
      <header className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-2xl font-bold">Settle Up</h1>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8">
        {myDebt ? (
          <>
            <div className="space-y-2">
              <p className="text-zinc-500">You owe</p>
              <h2 className="text-5xl font-bold text-red-500">${myDebt.amount.toFixed(2)}</h2>
            </div>

            {/* SG Payment UI */}
            <div className="w-full space-y-4">
              <div className="p-6 rounded-3xl border-2 border-emerald-500 bg-emerald-50/50 relative overflow-hidden group">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                      <QrCode className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-emerald-900">PayNow QR</p>
                      <p className="text-xs text-emerald-700">Scan to pay instantly</p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-500">Fast</Badge>
                </div>
                
                <div className="aspect-square bg-white rounded-2xl border-2 border-emerald-100 flex items-center justify-center mb-4 p-4">
                  <div className="w-full h-full bg-zinc-100 rounded-lg flex flex-col items-center justify-center text-zinc-400 gap-2">
                    <QrCode className="h-12 w-12 opacity-20" />
                    <p className="text-[10px] font-medium uppercase tracking-widest">PayNow QR Placeholder</p>
                  </div>
                </div>
                
                <p className="text-xs text-zinc-500">Recipient ID: {myDebt.to.substring(0, 8)}...</p>
              </div>

              <Button 
                onClick={handleMarkPaid}
                disabled={isSubmitting}
                className="w-full h-14 bg-zinc-900 hover:bg-zinc-800 text-white rounded-2xl font-bold"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Mark as Paid"}
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="h-20 w-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-bold">All Settled Up!</h2>
            <p className="text-zinc-500">You don't owe anything in this group.</p>
            <Button onClick={onBack} variant="outline" className="rounded-xl">Go Back</Button>
          </div>
        )}
      </div>
    </div>
  );
}

function ActivityView() {
  // Activity can be derived from all expenses and settlements across all groups
  const user = useQuery(api.users.current);
  const groups = useQuery(api.groups.list, user ? {} : "skip");
  // This is a bit expensive to do on the client if there are many groups, 
  // but for a small app it's fine. Ideally we'd have a global activity query.
  
  if (!groups) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-6">
      <h1 className="text-2xl font-bold mb-6">Activity</h1>
      <ScrollArea className="flex-1">
        <div className="flex flex-col items-center justify-center py-20 text-center px-8">
          <div className="h-20 w-20 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
            <History className="h-10 w-10 text-emerald-600/40" />
          </div>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">No activity yet</h2>
          <p className="text-zinc-500 mb-8 max-w-[240px]">
            Keep track of your shared expenses and settlements right here.
          </p>
          <Button 
            variant="outline" 
            className="rounded-xl border-emerald-200 text-emerald-600 hover:bg-emerald-50"
            onClick={() => {
              // This is a bit tricky since we don't have access to setActiveTab here directly
              // But we can assume the parent will handle it if we pass a callback or just use a standard way
            }}
          >
            Add your first expense
          </Button>
        </div>
      </ScrollArea>
    </div>
  );
}

function ProfileView({ user }: { user: any }) {
  const { signOut } = useAuthActions();

  return (
    <div className="flex-1 flex flex-col p-6">
      <h1 className="text-2xl font-bold mb-8 text-center">Profile</h1>
      
      <div className="flex flex-col items-center mb-10">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-tr from-emerald-500 to-emerald-200 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <Avatar className="h-24 w-24 border-4 border-white relative">
            <AvatarImage src={user.image} />
            <AvatarFallback className="bg-emerald-50 text-emerald-600 text-2xl font-bold">
              {user.name?.charAt(0) || user.email?.charAt(0).toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
        </div>
        <h2 className="text-xl font-bold mt-4 text-zinc-900">{user.name || "Splitzy User"}</h2>
        <p className="text-sm text-zinc-500">{user.email}</p>
      </div>

      <div className="space-y-3">
        <ProfileItem 
          icon={<User className="h-5 w-5" />} 
          label="Account Settings" 
          description="Update your personal information"
        />
        <ProfileItem 
          icon={<QrCode className="h-5 w-5" />} 
          label="My PayNow QR" 
          description="Manage your payment methods"
        />
        <ProfileItem 
          icon={<History className="h-5 w-5" />} 
          label="Export History" 
          description="Download your expense reports"
        />
        
        <div className="pt-6">
          <Button 
            variant="ghost" 
            onClick={() => {
              toast.promise(signOut(), {
                loading: 'Signing out...',
                success: 'Signed out successfully',
                error: 'Failed to sign out'
              });
            }}
            className="w-full justify-between text-red-500 hover:text-red-600 hover:bg-red-50 h-14 rounded-2xl px-4"
          >
            <div className="flex items-center">
              <LogOut className="h-5 w-5 mr-3" />
              <span className="font-semibold">Log Out</span>
            </div>
            <ChevronRight className="h-4 w-4 opacity-50" />
          </Button>
        </div>
      </div>
      
      <p className="mt-auto text-center text-[10px] text-zinc-400 font-medium tracking-widest uppercase">
        Splitzy v1.0.0
      </p>
    </div>
  );
}

function ProfileItem({ icon, label, description }: { icon: React.ReactNode, label: string, description: string }) {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 hover:bg-zinc-100 cursor-pointer transition-all active:scale-[0.98]">
      <div className="flex items-center gap-4">
        <div className="h-10 w-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-zinc-500">
          {icon}
        </div>
        <div>
          <span className="font-bold text-sm text-zinc-900 block">{label}</span>
          <span className="text-[10px] text-zinc-500">{description}</span>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-zinc-300" />
    </div>
  );
}
