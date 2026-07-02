/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/
import { MoveStruct } from '../../../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import * as balance from '../sui/balance.js';
const $moduleName = '0x3::staking_pool';
export const StakedSui = new MoveStruct({ name: `${$moduleName}::StakedSui`, fields: {
        id: bcs.Address,
        /** ID of the staking pool we are staking with. */
        pool_id: bcs.Address,
        /** The epoch at which the stake becomes active. */
        stake_activation_epoch: bcs.u64(),
        /** The staked SUI tokens. */
        principal: balance.Balance
    } });