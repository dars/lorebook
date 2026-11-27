import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), is: vi.fn(), order: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: {getUser:mocks.getUser}, from:mocks.from }) }));
import { fetchCustomSubclasses } from './actions';
beforeEach(() => {
  vi.clearAllMocks();
  const query = {select:mocks.select,eq:mocks.eq,is:mocks.is,order:mocks.order,then:(resolve:(v:unknown)=>unknown)=>Promise.resolve({data:[],error:null}).then(resolve)};
  for(const fn of [mocks.from,mocks.select,mocks.eq,mocks.is,mocks.order]) fn.mockReturnValue(query);
});
describe('收藏子職讀取', () => {
  it('依登入帳號、母職業及未刪除狀態查詢', async () => {
    mocks.getUser.mockResolvedValue({data:{user:{id:'owner'}}});
    expect(await fetchCustomSubclasses('Cleric')).toEqual({subclasses:[],error:null});
    expect(mocks.eq).toHaveBeenCalledWith('user_id','owner');
    expect(mocks.eq).toHaveBeenCalledWith('class_en','Cleric');
    expect(mocks.is).toHaveBeenCalledWith('deleted_at',null);
  });
  it('未登入不查詢收藏', async () => {
    mocks.getUser.mockResolvedValue({data:{user:null}});
    expect((await fetchCustomSubclasses()).error).toBe('需要登入');
    expect(mocks.from).not.toHaveBeenCalled();
  });
});
